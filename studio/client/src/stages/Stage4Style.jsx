import React from 'react';
import TemplatesView from '../components/TemplatesView';

export default function Stage4Style({
  project,
  onUpdateProject,
  onProjectSynced,
  onNextStage,
  language = 'es'
}) {
  return (
    <div className="h-full flex flex-col min-h-0 overflow-hidden animate-fadeIn">
      <TemplatesView
        project={project}
        onUpdateProject={onUpdateProject}
        onProjectSynced={onProjectSynced}
        onNextStage={onNextStage}
        language={language}
        embeddedInStage4={true}
      />
    </div>
  );
}
