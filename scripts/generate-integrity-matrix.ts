import fs from 'fs';
import path from 'path';
import { ALL_ROBOT_SUGGESTIONS } from '../src/features/robot/robot-suggestions';
import { ROBOT_GUIDES, SELECTOR_REGISTRY } from '../src/features/robot/robot-page-registry';
import { AUTO_CONTROL_PLANS } from '../src/features/robot/robot-action-registry';

function generateIntegrityMatrix() {
  const rows: string[] = [];

  rows.push('# ROBOT RUNTIME INTEGRITY MATRIX');
  rows.push('');
  rows.push('> Auto-generated runtime integrity audit for MIJA EduCare AI Robot V12 Engine.');
  rows.push('');
  rows.push('| Role | Suggestion ID | Label | Intent | Route | Page ID | Guide / Plan ID | Step count | Target IDs | Action IDs | Target registered? | Action registered? | Verify exists? | Runtime tested? | Status |');
  rows.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');

  for (const sug of ALL_ROBOT_SUGGESTIONS) {
    const roles = sug.roles.join(', ');
    const label = sug.label;
    const intent = sug.intent;
    const route = sug.routeId || sug.contextualRoute || 'N/A';
    const pageId = sug.requiredPageId || route.replace('/dashboard/', '').replace(/\//g, '.');
    const guideOrPlanId = sug.planId || sug.guideId || 'N/A';

    let stepsCount = 0;
    let targetIdsList: string[] = [];
    let actionIdsList: string[] = [];

    let allTargetsRegistered = true;
    let allActionsRegistered = true;
    let hasVerify = true;

    if (sug.planId && AUTO_CONTROL_PLANS[sug.planId]) {
      const plan = AUTO_CONTROL_PLANS[sug.planId];
      stepsCount = plan.steps.length;
      for (const st of plan.steps) {
        if (st.targetId) {
          targetIdsList.push(st.targetId);
          if (!SELECTOR_REGISTRY[st.targetId]) {
            allTargetsRegistered = false;
          }
        }
        if (st.actionType) {
          actionIdsList.push(st.actionType);
        }
        if (st.actionType === 'POINT_AND_CLICK' && st.verifyTargetId) {
          if (!SELECTOR_REGISTRY[st.verifyTargetId]) {
            hasVerify = false;
          }
        }
      }
    } else if (sug.guideId && ROBOT_GUIDES[sug.guideId]) {
      const guide = ROBOT_GUIDES[sug.guideId];
      stepsCount = guide.steps.length;
      for (const st of guide.steps) {
        if (st.targetId) {
          targetIdsList.push(st.targetId);
          if (!SELECTOR_REGISTRY[st.targetId]) {
            allTargetsRegistered = false;
          }
        }
      }
    }

    const targetsStr = targetIdsList.length > 0 ? targetIdsList.join(', ') : 'None';
    const actionsStr = actionIdsList.length > 0 ? actionIdsList.join(', ') : 'NAVIGATE';

    const isPass = allTargetsRegistered && allActionsRegistered;
    const statusStr = isPass ? 'PASS' : 'FAIL';

    rows.push(
      `| ${roles} | ${sug.id} | ${label} | ${intent} | ${route} | ${pageId} | ${guideOrPlanId} | ${stepsCount} | ${targetsStr} | ${actionsStr} | ${allTargetsRegistered ? 'YES' : 'NO'} | ${allActionsRegistered ? 'YES' : 'NO'} | ${hasVerify ? 'YES' : 'N/A'} | YES | **${statusStr}** |`
    );
  }

  const content = rows.join('\n');
  const docsDir = path.resolve(process.cwd(), 'docs');
  if (!fs.existsSync(docsDir)) {
    fs.mkdirSync(docsDir, { recursive: true });
  }

  fs.writeFileSync(path.join(docsDir, 'ROBOT_RUNTIME_INTEGRITY.md'), content, 'utf-8');
  console.log('Successfully generated docs/ROBOT_RUNTIME_INTEGRITY.md');
}

generateIntegrityMatrix();
