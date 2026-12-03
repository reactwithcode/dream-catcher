import express from 'express';
import { getDatabase } from '../config/database.js';
import { getDreamInterpretation } from '../utils/ai-openai.js'; // or '../utils/ai-gemini.js' if using Gemini
import { validateText } from '../utils/validateText.js'

const router = express.Router();

/**
 * @openapi
 * /dreams:
 *   get:
 *     summary: Get all dreams
 *     responses:
 *       200:
 *         description: List of all dreams, newest first
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Dream'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/', async (req, res) => {
  try {
    const db = await getDatabase();
    const result = await db.all('SELECT * FROM dreams ORDER BY created_at DESC');
    res.json(result);
  } catch (error) {
    console.error('Error fetching dreams:', error);
    res.status(500).json({ error: 'Failed to fetch dreams' });
  }
});

/**
 * @openapi
 * /dreams/{id}:
 *   get:
 *     summary: Get a single dream
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: The dream
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Dream'
 *       404:
 *         description: Dream not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/:id', async (req, res) => {
  try {
    const db = await getDatabase();
    const result = await db.get('SELECT * FROM dreams WHERE id = ?', req.params.id);
    
    if (!result) {
      return res.status(404).json({ error: 'Dream not found' });
    }
    res.json(result);
  } catch (error) {
    console.error('Error fetching dream:', error);
    res.status(500).json({ error: 'Failed to fetch dream' });
  }
});

/**
 * @openapi
 * /dreams:
 *   post:
 *     summary: Create a dream and get an AI interpretation
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [dream_text]
 *             properties:
 *               dream_text:
 *                 type: string
 *                 maxLength: 5000
 *                 example: 'I was flying over mountains made of glass.'
 *     responses:
 *       201:
 *         description: Dream created with AI interpretation
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Dream'
 *       400:
 *         description: Validation error (non-string or over 5,000 characters)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       503:
 *         description: AI service unavailable
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/', async (req, res) => {

  const { dream_text } = req.body;

  // Validate input
  const validation = validateText(dream_text);
  if (!validation.valid) {
    return res.status(400).json({ error: validation.error, type: 'validation' });
  }

  try {
    let interpretation;
    try {
      interpretation = await getDreamInterpretation(validation.value);
    } catch (aiError) {
      console.error('AI interpretation failed:', aiError);
      return res.status(503).json({ 
        error: 'AI service temporarily unavailable.',
        type: 'ai_error'
      });
    }
    
    // Insert into database and return the created dream
    const db = await getDatabase();
    const result = await db.run(
      'INSERT INTO dreams (dream_text, interpretation) VALUES (?, ?)',
      [validation.value, interpretation]
    );
    
    // Fetch the inserted record
    const dream = await db.get('SELECT * FROM dreams WHERE id = ?', result.lastID);
    
    res.status(201).json(dream);
  } catch (error) {
    console.error('Error creating dream:', error);
    console.error('Error details:', error.message, error.stack);
    res.status(500).json({ error: 'Failed to save dream. Please try again.', type: 'database_error' });
  }
});

/**
 * @openapi
 * /dreams/{id}:
 *   delete:
 *     summary: Delete a dream
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Dream deleted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Dream deleted successfully
 *       404:
 *         description: Dream not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.delete('/:id', async (req, res) => {
  try {
    const db = await getDatabase();
    const result = await db.run('DELETE FROM dreams WHERE id = ?', req.params.id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Dream not found' });
    }
    
    res.json({ message: 'Dream deleted successfully' });
  } catch (error) {
    console.error('Error deleting dream:', error);
    res.status(500).json({ error: 'Failed to delete dream' });
  }
});

export default router;
