import { Router, Request, Response } from 'express';
import { Octokit } from '@octokit/rest';

const router = Router();

// GitHub API client — reads token from environment variable GITHUB_TOKEN
// Never hardcode the token; set it in your shell: export GITHUB_TOKEN=your_token
const getOctokit = () => {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('GITHUB_TOKEN environment variable not set');
  return new Octokit({ auth: token });
};

// POST /api/github/issue — Create an issue when a user reports broken content
router.post('/issue', async (req: Request, res: Response) => {
  const { owner, repo, title, body, labels } = req.body;

  if (!owner || !repo || !title) {
    res.status(400).json({ error: 'owner, repo, and title are required' });
    return;
  }

  try {
    const octokit = getOctokit();
    const result = await octokit.issues.create({
      owner,
      repo,
      title,
      body: body || '',
      labels: labels || [],
    });
    res.json({ success: true, issue: result.data });
  } catch (err: any) {
    console.error('[GitHub API error]', err.message);
    res.status(500).json({ error: 'Failed to create GitHub issue', details: err.message });
  }
});

// GET /api/github/repos — List all repos for the authenticated user
router.get('/repos', async (req: Request, res: Response) => {
  try {
    const octokit = getOctokit();
    const result = await octokit.repos.listForAuthenticatedUser({ per_page: 100 });
    res.json({ repos: result.data.map(r => ({ name: r.name, full_name: r.full_name, private: r.private })) });
  } catch (err: any) {
    console.error('[GitHub API error]', err.message);
    res.status(500).json({ error: 'Failed to fetch repos', details: err.message });
  }
});

export default router;
