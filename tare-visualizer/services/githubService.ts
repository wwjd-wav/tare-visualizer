
const GITHUB_OWNER = 'wwjd-wav';

export const IMAGE_REPOS = ['vis-imgs-jp', 'vis-imgs-other'];
export const VIDEO_REPOS = ['vis-vids-flora', 'vis-vids-thailand', 'vis-vids-wwjd'];

const isImage = (path: string) => /\.(jpe?g|png|gif|webp)$/i.test(path);
const isVideo = (path: string) => /\.(mp4|webm|mov)$/i.test(path);

interface GitHubFile {
  path: string;
  type: 'blob' | 'tree';
}

const processGithubResponse = (data: any, repo: string, type: 'image' | 'video'): string[] => {
    const fileFilter = type === 'image' ? isImage : isVideo;
    const files = data.tree
      .filter((file: GitHubFile) => file.type === 'blob' && fileFilter(file.path))
      .map((file: GitHubFile) => `https://wwjd-wav.github.io/${repo}/${file.path.replace(/ /g, '%20')}`);
    return files;
}

export const listFiles = async (repo: string, type: 'image' | 'video'): Promise<string[]> => {
  if (!repo) return [];
  const url = `https://api.github.com/repos/${GITHUB_OWNER}/${repo}/git/trees/main?recursive=1`;
  try {
    const response = await fetch(url);
    if (!response.ok) {
        // Fallback for repos that might use 'master'
        if (response.status === 404) {
            const masterUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${repo}/git/trees/master?recursive=1`;
            const masterResponse = await fetch(masterUrl);
            if (!masterResponse.ok) {
                 throw new Error(`GitHub API failed for main and master branches: ${masterResponse.statusText}`);
            }
            return processGithubResponse(await masterResponse.json(), repo, type);
        }
      throw new Error(`GitHub API failed: ${response.statusText}`);
    }
    return processGithubResponse(await response.json(), repo, type);
  } catch (error) {
    console.error(`Error fetching file list for repo ${repo}:`, error);
    return [];
  }
};
