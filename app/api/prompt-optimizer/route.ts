
import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextResponse } from 'next/server';

// Ensure API key is available
const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY || process.env.GEMINI_API_KEY;

export async function POST(req: Request) {
    if (!apiKey) {
        console.error("Prompt Optimizer: API Key is missing");
        return NextResponse.json(
            { error: 'Gemini API key is not configured' },
            { status: 500 }
        );
    }

    try {
        const { prompt, targetModel } = await req.json();

        if (!prompt) {
            return NextResponse.json(
                { error: 'Prompt is required' },
                { status: 400 }
            );
        }

        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-2.5 -flash' });

        let systemInstruction = "";

        switch (targetModel) {
            case 'midjourney':
                systemInstruction = `Act as an expert prompt engineer for Midjourney v6. 
                Your goal is to take a simple user concept and potential specific details, and transform it into a highly detailed, photorealistic prompt optimized for Midjourney v6.
                Include specific technical parameters like --v 6, --ar (aspect ratio if relevant to subject), lighting specifications, camera angles, and style descriptors.
                Focus on visual descriptors, textures, lighting, and composition.
                Return ONLY the final prompt string, no conversational filler.`;
                break;
            case 'dalle3':
                systemInstruction = `Act as an expert prompt engineer for DALL-E 3.
                DALL-E 3 thrives on natural language and descriptive detail.
                Expand the user's prompt into a rich vivid description. Focus on specific visual details, mood, atmosphere, and artistic style.
                Do not use "styles" as keywords (like ArtStation), instead describe the visual style in natural language.
                Return ONLY the final prompt string, no conversational filler.`;
                break;
            case 'stable-diffusion':
                systemInstruction = `Act as an expert prompt engineer for Stable Diffusion XL.
                Focus on comma-separated keywords, specific artist styles, technical quality boosters (masterpiece, best quality, 8k, ultra-detailed), and explicit description of the subject.
                Include a "Negative Prompt" section if useful, labeled as "Negative Prompt:".
                Return existing prompt optimized with these keywords. Return ONLY the final prompt text.`;
                break;
            default: // general-llm
                systemInstruction = `Act as an expert prompt engineer for Large Language Models (like GPT-4 or Claude).
                Optimize the following prompt to be clear, specific, structured, and less prone to hallucinations.
                Use techniques like assigning a persona, chain-of-thought, and clear constraints.
                Return ONLY the final prompt text.`;
        }

        const fullPrompt = `${systemInstruction}\n\nUser Input: "${prompt}"\n\nOptimized Prompt:`;

        const result = await model.generateContent(fullPrompt);
        const response = await result.response;
        const text = response.text();

        return NextResponse.json({ optimizedPrompt: text.trim() });

    } catch (error: any) {
        console.error('Error in prompt optimizer:', error);
        return NextResponse.json(
            { error: 'Failed to process request', details: error.message },
            { status: 500 }
        );
    }
}
