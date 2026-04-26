import { Router } from 'express';
const router = Router();
router.post('/', (req, res) => res.json({ message: 'Upload stub' }));
export default router;
