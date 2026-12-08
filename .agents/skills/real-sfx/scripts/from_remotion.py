#!/usr/bin/env python3
"""Read the moments straight out of a Remotion composition (no rendering, no frame analysis).

  python from_remotion.py path/to/video_or_remotion_dir --out work/moments.json [--video render.mp4]
  python from_remotion.py path/to/Root.jsx --out work/moments.json [--video render.mp4]

Timings are exact because they come from the composition itself:
  * RAW_SCENES / VIDEO_SCENES (Root.jsx / project.json):
      - every scene after t=0          -> "cut" at scene start
      - every enabled Remotion element -> "onset" / "burst" at element entrance / interactive peak
  * JSX <Sequence> & motion hooks (spring / interpolate):
      - every top-level <Sequence>     -> "cut" at from/fps (t=0 becomes "onset" hook)
      - every nested <Sequence>        -> "onset" at accumulated (parent_from + from)/fps
      - every spring({ frame: frame - D })              -> "onset"
      - every interpolate(frame, [S, E], ...)          -> "onset" or "burst" (when E - S <= 8 frames)

The output has the same shape as find_moments.py's moments.json, so suggest_cues.py, from_cues.py,
mix.py and critique.py work on it unchanged. `hint` carries the scene/element id/label/text so UI cues can be chosen.
"""
import argparse
import ast
import json
import operator
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

STRONG = ("title", "headline", "logo", "hero", "cta", "h1", "wordmark", "brand", "hook", "store")
MEDIUM = ("card", "panel", "modal", "stat", "number", "counter", "button", "btn", "badge", "chart", "icon",
          "device", "product", "grid", "split", "checklist", "bars", "question", "spring", "pop")
WEAK = ("caption", "subtitle", "sub", "text", "label", "body", "copy", "bg", "background", "shape", "progress")

DEFAULT_FPS = 30.0
ENTRY_FILES = (
    "remotion/Root.jsx",
    "remotion/Root.tsx",
    "Root.jsx",
    "Root.tsx",
    "src/Root.jsx",
    "src/Root.tsx",
    "remotion/ViralComposition.jsx",
    "ViralComposition.jsx",
    "src/ViralComposition.jsx",
    "src/index.jsx",
    "src/index.tsx",
    "index.jsx",
    "index.tsx",
    "scenes.json",
    "project.json",
)

_BIN_OPS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.FloorDiv: operator.floordiv,
}
_UNARY_OPS = {
    ast.UAdd: operator.pos,
    ast.USub: operator.neg,
}


def safe_num_eval(expr, env=None):
    """Safely evaluate simple arithmetic expressions such as '120', '4 * fps', or '6.5 * 30'."""
    if expr is None:
        return None
    s = str(expr).strip()
    if not s:
        return None
    try:
        return float(s)
    except ValueError:
        pass
    try:
        node = ast.parse(s, mode="eval").body
    except SyntaxError:
        return None

    env = env or {}

    def _eval(n):
        if isinstance(n, ast.Constant) and isinstance(n.value, (int, float)):
            return float(n.value)
        if isinstance(n, ast.Name) and n.id in env:
            return float(env[n.id])
        if isinstance(n, ast.UnaryOp) and type(n.op) in _UNARY_OPS:
            return float(_UNARY_OPS[type(n.op)](_eval(n.operand)))
        if isinstance(n, ast.BinOp) and type(n.op) in _BIN_OPS:
            return float(_BIN_OPS[type(n.op)](_eval(n.left), _eval(n.right)))
        raise ValueError("unsupported expression")

    try:
        return float(_eval(node))
    except Exception:
        return None


def strength_of(hint):
    h = (hint or "").lower()
    if any(k in h for k in STRONG):
        return 0.9
    if any(k in h for k in MEDIUM):
        return 0.7
    if any(k in h for k in WEAK):
        return 0.4
    return 0.55


def resolve_input_file(target):
    p = Path(target)
    if p.is_file():
        return p
    if not p.is_dir():
        sys.exit(f"composition not found: {p}")
    for rel in ENTRY_FILES:
        cand = p / rel
        if cand.exists():
            return cand
    for ext in ("*.jsx", "*.tsx"):
        found = sorted(p.rglob(ext))
        if found:
            return found[0]
    sys.exit(f"no Remotion composition or project.json found in: {p}")


def extract_balanced_bracket(text, open_idx, open_ch="[", close_ch="]"):
    depth = 0
    q = None
    i = open_idx
    n = len(text)
    while i < n:
        ch = text[i]
        if q:
            if ch == "\\":
                i += 2
                continue
            if ch == q:
                q = None
        elif ch in "\"'`":
            q = ch
        elif ch == open_ch:
            depth += 1
        elif ch == close_ch:
            depth -= 1
            if depth == 0:
                return text[open_idx:i + 1]
        i += 1
    return None


def extract_json_scenes_from_text(text):
    for var_name in ("RAW_SCENES", "VIDEO_SCENES", "SCENES"):
        m = re.search(rf"\b(?:const|export\s+const|let)\s+{var_name}\s*=\s*\[", text)
        if m:
            arr_txt = extract_balanced_bracket(text, m.end() - 1, "[", "]")
            if arr_txt:
                try:
                    data = json.loads(arr_txt)
                    if isinstance(data, list):
                        return data
                except json.JSONDecodeError:
                    pass
    return None


def extract_scenes_from_json_file(path):
    data = json.loads(path.read_text(encoding="utf-8-sig"))
    if isinstance(data, list):
        return data, DEFAULT_FPS, None
    if not isinstance(data, dict):
        return None, DEFAULT_FPS, None
    if "storyboardScenes" in data:
        return data.get("storyboardScenes") or [], float(data.get("fps") or DEFAULT_FPS), data.get("duration")
    if "composition" in data and isinstance(data["composition"], dict):
        comp = data["composition"]
        return comp.get("storyboardScenes") or [], float(comp.get("fps") or DEFAULT_FPS), comp.get("duration")
    # Brand project.json with activeVideoId + videos[]
    videos = data.get("videos")
    if isinstance(videos, list) and videos:
        active_id = data.get("activeVideoId")
        vid = next((v for v in videos if v.get("id") == active_id), videos[0])
        comp = vid.get("composition") or {}
        if isinstance(comp, dict) and comp.get("storyboardScenes"):
            return comp["storyboardScenes"], float(comp.get("fps") or DEFAULT_FPS), comp.get("duration")
    return None, DEFAULT_FPS, None


def moments_from_scenes(scenes, fps=DEFAULT_FPS):
    moments = []
    cursor = 0.0
    for idx, sc in enumerate(scenes):
        if not isinstance(sc, dict):
            continue
        dur = float(sc.get("duration") or sc.get("durationSeconds") or 3.0)
        start = float(sc["start"]) if sc.get("start") is not None else cursor
        cursor = max(cursor + dur, start + dur)
        sc_hint = " ".join(
            b for b in [str(sc.get("id") or ""), str(sc.get("label") or ""), str(sc.get("text") or "")[:36]] if b
        ).strip()
        moments.append({
            "t": round(start, 3),
            "kind": "cut" if idx > 0 else "onset",
            "strength": 0.85 if idx > 0 else 0.8,
            "hint": sc_hint or f"scene-{idx + 1}",
            "source": "scene",
            "scene_s": round(dur, 3),
        })

        for el in (sc.get("elements") or []):
            if not isinstance(el, dict) or el.get("enabled") is False:
                continue
            eid = str(el.get("elementId") or el.get("id") or "")
            # Continuous overlays do not trigger discrete entry SFX hits
            if eid in ("el-segmented-progress", "el-tiktok-captions"):
                continue
            props = el.get("props") or {}
            ename = str(el.get("name") or eid or "element")
            subtitle_hint = " ".join(
                str(props.get(k) or "") for k in ("label", "headline", "title", "productTitle", "buttonText", "caption")
            ).strip()
            ehint = f"{eid} {ename} {subtitle_hint}"[:60].strip()

            base_delay_f = float(props.get("delayFrames") or 0)
            if eid == "el-spring-pop-text" and "delayFrames" not in props:
                base_delay_f = 4.0

            moments.append({
                "t": round(start + base_delay_f / fps, 3),
                "kind": "onset",
                "strength": strength_of(ehint),
                "hint": ehint,
                "source": "remotion-element",
            })

            # Sub-events matching ViralComposition.jsx timings
            if eid == "el-split-comparison":
                moments.append({
                    "t": round(start + (base_delay_f + 8.0) / fps, 3),
                    "kind": "onset",
                    "strength": 0.7,
                    "hint": f"{eid} right-panel {props.get('rightLabel', '')}"[:60].strip(),
                    "source": "remotion-element",
                })
            elif eid == "el-benefits-checklist":
                items = [line.strip() for line in str(props.get("itemsText") or "").splitlines() if line.strip()]
                for i_idx, item in enumerate(items[1:], start=1):
                    moments.append({
                        "t": round(start + (base_delay_f + i_idx * 7.0) / fps, 3),
                        "kind": "onset",
                        "strength": 0.65,
                        "hint": f"{eid} item-{i_idx + 1} {item[:28]}".strip(),
                        "source": "remotion-element",
                    })
            elif eid == "el-cta-store-card":
                moments.append({
                    "t": round(start + (base_delay_f + 26.0) / fps, 3),
                    "kind": "burst",
                    "strength": 0.9,
                    "hint": f"cta button click {props.get('buttonText', '')}"[:60].strip(),
                    "source": "remotion-element",
                })

    return moments, cursor


def extract_jsx_attr(attrs_text, attr_name, env):
    # Matches name={expr} or name="str"
    m_brace = re.search(rf"\b{re.escape(attr_name)}\s*=\s*\{{", attrs_text)
    if m_brace:
        block = extract_balanced_bracket(attrs_text, m_brace.end() - 1, "{", "}")
        if block:
            inner = block[1:-1].strip()
            val = safe_num_eval(inner, env)
            return val if val is not None else inner
    m_str = re.search(rf'\b{re.escape(attr_name)}\s*=\s*(["\'])(.*?)\1', attrs_text)
    if m_str:
        return m_str.group(2)
    return None


def parse_jsx_file(text, fps_override=None):
    warnings = []
    env = {"fps": DEFAULT_FPS, "FPS": DEFAULT_FPS}

    # Pick numeric constants in module scope (e.g. const fps = 30; const introEnd = 120;)
    for cm in re.finditer(r"\bconst\s+([A-Za-z_]\w*)\s*=\s*([0-9]+(?:\.[0-9]+)?)\s*;", text):
        env[cm.group(1)] = float(cm.group(2))

    # Extract fps & durationInFrames from <Composition ... />
    fps = float(fps_override or env.get("fps") or DEFAULT_FPS)
    root_dur = None
    comp_m = re.search(r"<Composition\b([^>]*?)/?>", text, re.DOTALL)
    if comp_m:
        cattrs = comp_m.group(1)
        fval = extract_jsx_attr(cattrs, "fps", env)
        if isinstance(fval, (int, float)) and fval > 0:
            fps = float(fval)
            env["fps"] = fps
            env["FPS"] = fps
        dval = extract_jsx_attr(cattrs, "durationInFrames", env)
        if isinstance(dval, (int, float)) and dval > 0:
            root_dur = round(float(dval) / fps, 3)

    moments = []

    # Parse nested <Sequence> tags with exact stack offsets & char spans
    seq_stack = []
    seq_spans = []  # (start_pos, end_pos, abs_from_frames)
    tag_re = re.compile(r"<(/?)Sequence\b([^>]*)>", re.DOTALL)
    for m in tag_re.finditer(text):
        is_close = bool(m.group(1))
        if is_close:
            if seq_stack:
                opened = seq_stack.pop()
                seq_spans.append((opened["pos"], m.end(), opened["abs_from"]))
            continue

        attrs = m.group(2)
        self_closing = attrs.rstrip().endswith("/")
        raw_from = extract_jsx_attr(attrs, "from", env)
        if raw_from is None:
            raw_from = 0.0
        if not isinstance(raw_from, (int, float)):
            warnings.append(f"unresolved <Sequence from={raw_from!r}>")
            raw_from = 0.0

        parent_from = seq_stack[-1]["abs_from"] if seq_stack else 0.0
        abs_from = parent_from + float(raw_from)
        dur_frames = extract_jsx_attr(attrs, "durationInFrames", env)
        dur_s = round(float(dur_frames) / fps, 3) if isinstance(dur_frames, (int, float)) else None
        seq_name = extract_jsx_attr(attrs, "name", env) or extract_jsx_attr(attrs, "id", env) or ""
        depth = len(seq_stack)
        t = round(abs_from / fps, 3)
        hint = f"{seq_name} Sequence".strip()

        if depth == 0:
            moments.append({
                "t": t,
                "kind": "cut",
                "strength": 0.85,
                "hint": hint[:60],
                "source": "sequence",
                **({"scene_s": dur_s} if dur_s is not None else {}),
            })
        else:
            moments.append({
                "t": t,
                "kind": "onset",
                "strength": strength_of(hint),
                "hint": hint[:60],
                "source": "sequence",
                **({"tween_s": dur_s} if dur_s is not None else {}),
            })

        if self_closing:
            seq_spans.append((m.start(), m.end(), abs_from))
        else:
            seq_stack.append({"pos": m.start(), "abs_from": abs_from})

    def enclosing_offset_frames(pos):
        # Innermost sequence span containing this source offset
        best = None
        for s_pos, e_pos, abs_f in seq_spans:
            if s_pos <= pos <= e_pos:
                if best is None or (e_pos - s_pos) < best[0]:
                    best = (e_pos - s_pos, abs_f)
        return best[1] if best else 0.0

    # Parse spring({ frame: ... }) calls
    for sm in re.finditer(r"\bspring\s*\(\s*\{", text):
        obj_txt = extract_balanced_bracket(text, sm.end() - 1, "{", "}")
        if not obj_txt:
            continue
        delay_frames = 0.0
        m_sub = re.search(r"\bframe\s*:\s*(?:Math\.max\(\s*0\s*,\s*)?frame\s*-\s*([0-9.]+)", obj_txt)
        if m_sub:
            delay_frames = float(m_sub.group(1))
        offset_f = enclosing_offset_frames(sm.start())
        t = round((offset_f + delay_frames) / fps, 3)
        # Try variable assignment name before spring()
        line_prefix = text[max(0, sm.start() - 80):sm.start()]
        var_m = re.search(r"(?:const|let|var)\s+([A-Za-z_]\w*)\s*=\s*$", line_prefix)
        hint = var_m.group(1) if var_m else "spring"
        moments.append({
            "t": t,
            "kind": "onset",
            "strength": max(0.55, strength_of(hint)),
            "hint": f"{hint} spring"[:60].strip(),
            "source": "remotion-spring",
        })

    # Parse interpolate(frame, [start, end, ...], ...) calls
    for im in re.finditer(r"\binterpolate\s*\(", text):
        call_txt = extract_balanced_bracket(text, im.end() - 1, "(", ")")
        if not call_txt:
            continue
        # Find the inputRange bracket array
        arr_m = re.search(r",\s*(\[[^\]]+\])", call_txt)
        if not arr_m:
            continue
        raw_nums = [x.strip() for x in arr_m.group(1)[1:-1].split(",")]
        vals = [safe_num_eval(x, env) for x in raw_nums]
        nums = [v for v in vals if v is not None]
        if len(nums) < 2:
            continue
        # Check relative frame delay (e.g. interpolate(frame - 6, [0, 15], ...))
        before_comma = call_txt[1:arr_m.start()].strip()
        delay_m = re.search(r"frame\s*-\s*([0-9.]+)", before_comma)
        base_delay = float(delay_m.group(1)) if delay_m else 0.0

        start_f = nums[0] + base_delay
        end_f = nums[-1] + base_delay
        span_f = max(0.0, end_f - start_f)
        offset_f = enclosing_offset_frames(im.start())
        t = round((offset_f + start_f) / fps, 3)
        dur_s = round(span_f / fps, 3)

        line_prefix = text[max(0, im.start() - 80):im.start()]
        var_m = re.search(r"(?:const|let|var)\s+([A-Za-z_]\w*)\s*=\s*$", line_prefix)
        hint = var_m.group(1) if var_m else "interpolate"
        is_burst = span_f <= 8.0 and not ("opacity" in hint.lower() or "fade" in hint.lower())
        kind = "burst" if is_burst else "onset"
        st = strength_of(hint)
        if is_burst:
            st = min(1.0, st + 0.15)
        moments.append({
            "t": t,
            "kind": kind,
            "strength": round(st, 2),
            "hint": f"{hint} interpolate"[:60].strip(),
            "source": "remotion-interpolate",
            "tween_s": dur_s,
        })

    return moments, fps, root_dur, warnings


def load_composition(path):
    p = Path(path)
    warnings = []
    text = p.read_text(encoding="utf-8-sig", errors="replace")

    if p.suffix.lower() == ".json":
        scenes, fps, root_dur = extract_scenes_from_json_file(p)
        if scenes is None:
            sys.exit(f"no storyboardScenes found in JSON: {p}")
        moments, calc_dur = moments_from_scenes(scenes, fps)
        return moments, root_dur or calc_dur, warnings

    # JSX / TSX / JS: check embedded RAW_SCENES first AND parse <Sequence> / hooks
    moments = []
    embedded_scenes = extract_json_scenes_from_text(text)
    jsx_moments, fps, root_dur, jsx_warn = parse_jsx_file(text)
    warnings.extend(jsx_warn)

    if embedded_scenes:
        sc_moments, calc_dur = moments_from_scenes(embedded_scenes, fps)
        moments.extend(sc_moments)
        # Also include explicit top-level hook/interpolate bursts if no elements overlap them
        for jm in jsx_moments:
            if jm["source"] in ("remotion-spring", "remotion-interpolate"):
                moments.append(jm)
        dur = root_dur or calc_dur
    else:
        moments.extend(jsx_moments)
        # Check sibling ViralComposition.jsx if Root.jsx delegates to it
        vc = p.parent / "ViralComposition.jsx"
        if not moments and vc.exists() and vc.resolve() != p.resolve():
            vc_moments, vc_fps, vc_dur, vc_warn = parse_jsx_file(vc.read_text(encoding="utf-8-sig", errors="replace"), fps)
            moments.extend(vc_moments)
            warnings.extend(vc_warn)
            root_dur = root_dur or vc_dur
        dur = root_dur

    tmax = max((m["t"] for m in moments), default=0.0)
    return moments, dur or max(tmax + 1.0, 1.0), warnings


def main():
    ap = argparse.ArgumentParser(description="Extract sound/motion moments directly from a Remotion project.")
    ap.add_argument("composition", help="Root.jsx, project.json, scenes.json, or project/remotion folder")
    ap.add_argument("--out", required=True, help="Output moments JSON file path")
    ap.add_argument("--video", help="Rendered video of this composition (optional, saved in output JSON)")
    ap.add_argument("--merge-ms", type=float, default=60, help="Merge moments of the same kind closer than this (ms)")
    a = ap.parse_args()

    comp_path = resolve_input_file(a.composition)
    moments, dur, warn = load_composition(comp_path)

    # First scene at t=0 is the hook, not a transition cut
    for m in moments:
        if m["kind"] == "cut" and m["t"] < 0.05:
            m["kind"], m["strength"] = "onset", 0.8

    moments.sort(key=lambda m: (m["t"], -m["strength"]))
    merged = []
    for m in moments:
        near = next((x for x in reversed(merged) if abs(x["t"] - m["t"]) * 1000 <= a.merge_ms), None)
        if near and (near["kind"] == m["kind"] or {near["kind"], m["kind"]} == {"cut", "onset"}):
            if m["strength"] > near["strength"] or (m["kind"] == "cut" and near["kind"] == "onset"):
                near.update(m)
            continue
        merged.append(m)

    merged = [m for m in merged if m["t"] <= dur + 0.001]
    ranked = sorted(m["strength"] for m in merged)
    for i, m in enumerate(merged):
        m["id"] = i
        m["pct"] = round(sum(1 for s in ranked if s <= m["strength"]) / max(1, len(ranked)), 2)

    res = {
        "video": str(Path(a.video).resolve()) if a.video else None,
        "composition": str(comp_path.resolve()),
        "info": {"duration": round(float(dur), 3), "source": "remotion", "has_audio": None},
        "moments": merged,
        "warnings": sorted(set(warn)),
    }
    Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    Path(a.out).write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")

    kinds = {}
    for m in merged:
        kinds[m["kind"]] = kinds.get(m["kind"], 0) + 1
    summary = ", ".join(f"{k}={v}" for k, v in kinds.items()) or "none"
    print(f"{comp_path.name}: {dur:.1f} s, {len(merged)} moments ({summary})")
    for w in res["warnings"]:
        print("WARN", w)
    if not a.video:
        print("note: render the Remotion composition and pass --video before mix.py")
    print("->", a.out)


if __name__ == "__main__":
    main()
