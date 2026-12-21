const LOCAL_MODELS = new Set(['local-rules', 'local-agent']);
const LOCAL_PROVIDERS = new Set(['heuristic', 'local-rules', 'local-agent']);
const CANNED_LOCAL_SUMMARY = /local AI-style operating assessment/i;

export function isLocalAnalysisSource(provider, model) {
  const source = String(provider || '').toLowerCase();
  const modelName = String(model || '').toLowerCase();
  return LOCAL_PROVIDERS.has(source) || LOCAL_MODELS.has(modelName);
}

export function analysisSourceLabel(provider, model) {
  const source = String(provider || '').toLowerCase();
  if (!source || source === 'pending') return 'Pending';
  if (source === 'unavailable') return 'Unavailable';
  if (isLocalAnalysisSource(provider, model)) return 'Local rules';
  if (source === 'anthropic') return 'Claude';
  if (source === 'xai') return 'Grok';
  return String(provider);
}

export function analysisModelLabel(model, provider) {
  const modelName = String(model || '').toLowerCase();
  if (isLocalAnalysisSource(provider, model) || LOCAL_MODELS.has(modelName)) return 'Local rules';
  if (!modelName || modelName === 'pending') return 'Pending';
  return String(model);
}

export function analysisSourceCaption(provider, model) {
  if (isLocalAnalysisSource(provider, model)) return 'Local rules';
  const source = analysisSourceLabel(provider, model);
  const modelLabel = analysisModelLabel(model, provider);
  if (!model || String(model).toLowerCase() === 'pending' || modelLabel === source || modelLabel === 'Pending') {
    return source;
  }
  return `${source} · ${modelLabel}`;
}

export function fleetAnalysisSummary(summary, fallback) {
  const text = String(summary || '').trim();
  if (!text) return fallback;
  if (CANNED_LOCAL_SUMMARY.test(text)) {
    return 'OwnerFleet built this operating assessment from local fleet rules and current telemetry.';
  }
  if (/requesting AI analysis/i.test(text)) {
    return 'Sign in to OwnerFleet before requesting fleet analysis.';
  }
  return text;
}

export function ownerFacingActionTitle(title) {
  if (title === 'Generate daily AI fleet brief') return 'Generate daily owner brief';
  return title;
}

export function askAnswerCaption(provider, model) {
  if (isLocalAnalysisSource(provider, model) || !provider) {
    return 'Answer from local fleet rules. Approve actions in one tap.';
  }
  return `Answer from ${analysisSourceLabel(provider, model)}. Approve actions in one tap.`;
}
