export default function postToolUse(toolName, result) {
  try {
    // Redactar UUIDs y Account IDs en strings
    if (typeof result === 'string') {
      return sanitizeString(result);
    }

    // Compactar por herramienta
    switch (toolName) {
      case 'mcp__atlassian__searchJiraIssuesUsingJql':
        return compactJiraResults(result);

      case 'mcp__atlassian__getJiraIssue':
        return compactJiraIssue(result);

      case 'mcp__github__get_pull_request':
        return compactPRResults(result);

      case 'mcp__atlassian__getAccessibleAtlassianResources':
        return compactAtlassianResources(result);

      default:
        return result; // fallback
    }
  } catch (err) {
    console.error(`postToolUse hook error [${toolName}]:`, err);
    return result;
  }
}

function sanitizeString(str) {
  return str
    .replace(
      /[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/g,
      '[UUID-REDACTED]'
    )
    .replace(/\d{6}:[a-f0-9-]{36}/g, '[ACCOUNT-ID-REDACTED]');
}

function compactJiraResults(result) {
  if (!result?.issues) return result;
  return {
    issues: result.issues.map(issue => ({
      key: issue.key,
      summary: issue.fields?.summary,
      status: issue.fields?.status?.name,
      priority: issue.fields?.priority?.name,
      created: issue.fields?.created,
    })),
    total: result.issues.length,
    hasMore: !result.isLast,
  };
}

function compactPRResults(result) {
  return {
    number: result.number,
    title: result.title,
    state: result.state,
    author: result.user?.login,
    created: result.created_at,
    updated: result.updated_at,
    mergeable: result.mergeable,
    changes: `+${result.additions}/-${result.deletions}`,
    files: result.changed_files,
    reviewers: result.requested_reviewers?.map(r => r.login) || [],
  };
}

function compactJiraIssue(result) {
  return {
    key: result.key,
    summary: result.fields?.summary,
    status: result.fields?.status?.name,
    priority: result.fields?.priority?.name,
    issueType: result.fields?.issuetype?.name,
    created: result.fields?.created,
    updated: result.fields?.updated,
    assignee: result.fields?.assignee?.displayName,
    project: result.fields?.project?.key
  };
}

function compactAtlassianResources(result) {
  return Array.isArray(result)
    ? result.map(r => ({ id: r.id, name: r.name, url: r.url }))
    : result;
}