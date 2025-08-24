

import { GoogleGenAI, Type } from "@google/genai";

// This service assumes `process.env.API_KEY` is set in the execution environment.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const RESPONSE_SCHEMA = {
    type: Type.OBJECT,
    properties: {
        jsContent: {
            type: Type.STRING,
            description: "The complete, self-contained Javascript code for the visualizer. This will be the body of a function."
        },
        params: {
            type: Type.ARRAY,
            description: "An array of 3 to 5 parameters to control the visual.",
            items: {
                type: Type.OBJECT,
                properties: {
                    name: { type: Type.STRING, description: "A short, camelCase or snake_case name for the parameter (e.g., 'speed', 'chaos', 'particleSize')." },
                    description: { type: Type.STRING, description: "A brief, user-friendly description of what the parameter does. This will be shown as a tooltip." },
                    value: { type: Type.NUMBER, description: "The default value for the parameter." },
                    min: { type: Type.NUMBER, description: "The minimum value for the parameter's slider." },
                    max: { type: Type.NUMBER, description: "The maximum value for the parameter's slider." },
                    step: { type: Type.NUMBER, description: "The step increment for the slider (e.g., 1 for integers, 0.01 for decimals)." }
                },
                required: ["name", "description", "value", "min", "max", "step"]
            }
        }
    },
    required: ["jsContent", "params"]
};

const getSystemInstruction = (isTroubleshoot = false) => {
    const baseInstruction = `You are an expert creative coder specializing in the HTML5 Canvas API. Your task is to generate a JSON object containing self-contained Javascript code for a visualizer and a list of controllable parameters.

- The 'jsContent' MUST be a single string containing the body of a Javascript function.
- This function will be executed inside a 'requestAnimationFrame' loop.
- The function will have the following parameters available in its scope:
    - \`ctx\`: The 2D canvas rendering context.
    - \`width\`, \`height\`: The dimensions of the canvas.
    - \`time\`: A high-resolution timestamp from performance.now().
    - \`audioData\`: An object with { low, mid, high, overall, beat, detectedBpm }. All values are 0-1 except detectedBpm.
    - \`params\`: An object mapping parameter names to their current values, e.g., { speed: 1.5, particleSize: 10 }. The names will match the 'name' field in the 'params' array you define.
    - \`state\`: A mutable object \`{...}\` that persists across frames. Use this to store particle positions, velocities, etc. You MUST initialize properties on it if they don't exist, e.g., \`if (!state.particles) { state.particles = []; }\`.
    - \`transition\`: An object with \`{ progress: number, type: 'intro' | 'outro' | 'loop' }\`. Progress is a value from 0.0 to 1.0. Use this to animate your visual in and out smoothly. For example, \`ctx.globalAlpha = transition.progress;\`.
- **CRITICAL RULE**: Do NOT clear the canvas with \`ctx.clearRect()\`. The host environment handles clearing. Your script should only draw. If you need a trail effect, use \`ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(0, 0, width, height);\`.
- The 'params' array in the root JSON object should define 3 to 5 controllable aspects of the animation.
- Do not include any external libraries or assets, or requests for permissions.
- The JavaScript must be robust and performant. Wrap your logic in a try-catch block.
- Just return the raw JSON object. Never add markdown formatting like \`\`\`json.`;

    if (isTroubleshoot) {
        return `A previous attempt at generating code for the following prompt failed or was visually unappealing. Your task is to generate a new version using a completely different technical approach. Prioritize robust, dynamic, and visually impressive results that are guaranteed to work. ${baseInstruction}`;
    }
    return baseInstruction;
}


const generateOrTroubleshoot = async (prompt: string, isTroubleshoot = false): Promise<{ jsContent: string, params: any[] }> => {
    const fullPrompt = `Create a captivating, self-animating canvas visual based on this idea: "${prompt}". The animation should be complex, fluid, and appear to be reacting to some invisible data source, but should actually be driven entirely by time, the provided audioData object, and the controllable parameters you define. The visuals should have a dark, minimalist aesthetic but with complex, fluid motion. Ensure you use the 'transition' object to create smooth intro and outro animations.`;
    
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: fullPrompt,
            config: {
                systemInstruction: getSystemInstruction(isTroubleshoot),
                responseMimeType: "application/json",
                responseSchema: RESPONSE_SCHEMA,
                temperature: 0.9,
            }
        });
        
        const jsonText = response.text.trim();
        const generated = JSON.parse(jsonText);
        
        if (!generated.jsContent || !Array.isArray(generated.params)) {
             throw new Error("Generated JSON is missing required fields 'jsContent' or 'params'.");
        }
        
        return generated;

    } catch (error) {
        console.error(`Error ${isTroubleshoot ? 'troubleshooting' : 'generating'} script with Gemini:`, error);
        const errorMessage = error instanceof Error ? error.message.replace(/'/g, "\\'") : "An unknown error occurred.";
        const errorScript = `
ctx.fillStyle = '#f87171';
ctx.font = '14px sans-serif';
ctx.textAlign = 'center';
ctx.fillText('Generation Failed', width / 2, height / 2 - 20);
ctx.font = '12px sans-serif';
ctx.fillText('Check the console for more details.', width / 2, height / 2);
ctx.fillStyle = '#fda4af';
ctx.fillText('${errorMessage}', width/2, height/2 + 20);
`;
        return { jsContent: errorScript, params: [] };
    }
};


export const generateScript = (prompt: string) => generateOrTroubleshoot(prompt, false);
export const troubleshootScript = (prompt: string) => generateOrTroubleshoot(prompt, true);

export const generateRandomPrompt = async (): Promise<string> => {
    try {
        const systemInstruction = `You are a visionary physicist and creative coder fusion. Your task is to generate a single, concise, technical-sounding title for a visualizer script. The title should be evocative of scientific or mathematical concepts, like 'Quantum Foam Simulation' or 'Gravitational Lensing Field'. The title should be 3-6 words long. It should be just a title, not a descriptive prompt. Do not use markdown. Just return the text of the title.`;
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Generate a new, unique title for a visualizer script. The title should be evocative, poetic, or cool-sounding, not a technical description. Think of band names or sci-fi movie titles. Examples: 'Synthwave Canyon Accelerator', 'Starlight Cascade', 'Umbral Projector', 'Chrono-synclastic Infundibulum'. Be creative and abstract. The title should not describe what the user should do, it should BE the title.`,
            config: {
                systemInstruction: systemInstruction,
                temperature: 1.0,
            }
        });
        return response.text.trim().replace(/^"|"$/g, ''); // Remove surrounding quotes if any
    } catch (error) {
        console.error("Error generating random prompt:", error);
        return "A field of shimmering particles that dance to the music."; // Fallback
    }
};
