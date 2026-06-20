const cds = require('@sap/cds');
const { GoogleGenAI } = require('@google/genai');

module.exports = cds.service.impl(async (srv) => {
  const db = await cds.connect.to('db');
  const { Games } = srv.entities;
  this.aiClient = new GoogleGenAI({ 
    apiKey: 'AQ.Ab8RN6KD9hMLvqHZLv4D4sBUJH4cu8uhOasXAdww-l-EEUsKZg',
    proyect: 'projects/165575503534'
  });

  // Create handler
  srv.on('CREATE', Games, async (req) => {
    const game = req.data;
    game.createdAt = new Date().toISOString();
    return await db.run(INSERT.into(Games).entries(game));
  });

  // Read handler
  srv.on('READ', Games, async (req) => {
    return await db.run(SELECT.from(Games));
  });

  // Update handler (for ongoing games)
  srv.on('UPDATE', Games, async (req) => {
    return await db.run(UPDATE(Games).set(req.data).where(req.data));
  });

  // iamove function handler
  srv.on('iamove', async (req) => {
    
    const { gameState } = req.data;

    const modelName = 'gemini-2.5-flash';         

    const response = await this.aiClient.models.generateContent({
        model: modelName,
        contents: "We are playing a game of tic-tac-toe, the cells are represented by this array: [ 1,2,4,8,16,32,64,128,256 ], the winning conditions are [ 7,56,448,73,146,292,273,84 ], you're player O, the current points for X are " + gameState.XPoints + ",the current points for O are " + gameState.OPoints + ". Based on this state, choose your next move and send it back to me in the shape of one Integer in field Action representing the cell you want to mark",
        config: {
            // Instruct the AI to act specifically as your game engine player
            systemInstruction: "You are an expert tic-tac-toe player. Analyze the state and choose the next strategic action.",
            // Forces Gemini to reply ONLY in structured JSON matching this schema
            responseMimeType: "application/json",
            responseSchema: {
                type: "OBJECT",
                properties: {
                    action: { type: "INTEGER", description: "The cell to mark" }
                },
                required: ["action"]
            },
            temperature: 0.7 // Balances standard strategy with unpredictable moves
        }
    });

    const aiAction = JSON.parse(response.text);
    return { move: aiAction.action };
  });
});
