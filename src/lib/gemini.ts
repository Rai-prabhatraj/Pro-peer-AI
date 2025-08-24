// lib/groq.ts
const apiKey = import.meta.env.VITE_GROQ_API_KEY || import.meta.env.VITE_PUBLIC_GROQ_API_KEY;

if (!apiKey) {
  console.warn('GROQ_API_KEY is not defined in environment variables. AI tutor will not work.');
}

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL_NAME = "llama3-70b-8192"; // Change to your preferred Groq model

// Start a chat (returns initial history structure)
const startChat = async () => {
  return {
    history: [],
  };
};

// Generate content using the Groq API
const generateContent = async (prompt: string, history: any[] = []) => {
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not configured. Please add your Groq API key to the environment variables.');
  }

  try {
    const messages = [
      ...history,
      { role: "user", content: prompt }
    ];

    const response = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL_NAME,
        messages,
        max_tokens: 2048,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Groq API response:', response.status, errorText);
      throw new Error(`Groq API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      console.error('Unexpected Groq API response format:', data);
      throw new Error('Invalid response format from Groq API');
    }
    
    return data.choices[0].message.content || "";
  } catch (error) {
    console.error("Error generating content:", error);
    throw error;
  }
};

// Fallback response generator for when API is not available
const generateFallbackResponse = (prompt: string) => {
  const topic = prompt.toLowerCase();
  
  const fallbackResponses = {
    math: `📌 **BRIEF OVERVIEW:**
Mathematics is the study of numbers, quantities, shapes, and patterns. It provides a foundation for understanding the world around us.

🎯 **KEY CONCEPTS:**
• **Numbers**: Basic counting and arithmetic
• **Algebra**: Using letters to represent unknown values
• **Geometry**: Study of shapes and spatial relationships

📝 **DETAILED EXPLANATION:**
• **Basic Operations**
  - Addition, subtraction, multiplication, and division
  - These are the building blocks of mathematics
• **Problem Solving**
  - Using mathematical concepts to solve real-world problems
  - Critical thinking and logical reasoning

💡 **EXAMPLES:**
• **Example 1**: Calculating the area of a rectangle
• **Example 2**: Solving for x in an equation

✨ **SUMMARY:**
Mathematics is essential for daily life and provides tools for understanding complex problems.`,

    science: `📌 **BRIEF OVERVIEW:**
Science is a systematic approach to understanding the natural world through observation, experimentation, and evidence-based reasoning.

🎯 **KEY CONCEPTS:**
• **Observation**: Gathering information through the senses
• **Hypothesis**: A proposed explanation for a phenomenon
• **Experiment**: A controlled test to validate hypotheses

📝 **DETAILED EXPLANATION:**
• **Scientific Method**
  - Systematic approach to research and discovery
  - Involves observation, hypothesis, experimentation, and conclusion
• **Evidence-Based Reasoning**
  - Using data and facts to support conclusions
  - Avoiding bias and personal opinion

💡 **EXAMPLES:**
• **Example 1**: Testing plant growth with different amounts of water
• **Example 2**: Observing chemical reactions in a laboratory

✨ **SUMMARY:**
Science provides a reliable method for understanding the world and making discoveries.`,

    history: `📌 **BRIEF OVERVIEW:**
History is the study of past events, people, and societies that have shaped the world we live in today.

🎯 **KEY CONCEPTS:**
• **Primary Sources**: Original documents and artifacts from the time period
• **Secondary Sources**: Interpretations and analyses of primary sources
• **Historical Context**: Understanding events within their time and place

📝 **DETAILED EXPLANATION:**
• **Historical Analysis**
  - Examining multiple perspectives on events
  - Understanding cause and effect relationships
• **Cultural Understanding**
  - Learning about different societies and cultures
  - Appreciating diversity and human experience

💡 **EXAMPLES:**
• **Example 1**: Analyzing letters from soldiers during wartime
• **Example 2**: Studying ancient artifacts to understand daily life

✨ **SUMMARY:**
History helps us understand the present by learning from the past.`,

    default: `📌 **BRIEF OVERVIEW:**
I'd be happy to help you learn about "${prompt}"! This is a fascinating topic that deserves careful study.

🎯 **KEY CONCEPTS:**
• **Core Principles**: Fundamental ideas that form the foundation
• **Important Terms**: Key vocabulary and definitions
• **Main Theories**: Established frameworks for understanding

📝 **DETAILED EXPLANATION:**
• **Understanding the Basics**
  - Start with fundamental concepts
  - Build knowledge step by step
• **Practical Applications**
  - How this knowledge is used in real life
  - Examples from everyday experience

💡 **EXAMPLES:**
• **Example 1**: Real-world applications of the concept
• **Example 2**: Common scenarios where this knowledge is useful

✨ **SUMMARY:**
Learning about "${prompt}" opens up new perspectives and opportunities for growth. Consider exploring related topics to deepen your understanding!`
  };

  // Determine which response to use based on the topic
  if (topic.includes('math') || topic.includes('algebra') || topic.includes('geometry') || topic.includes('calculus')) {
    return fallbackResponses.math;
  } else if (topic.includes('science') || topic.includes('physics') || topic.includes('chemistry') || topic.includes('biology')) {
    return fallbackResponses.science;
  } else if (topic.includes('history') || topic.includes('historical') || topic.includes('ancient') || topic.includes('war')) {
    return fallbackResponses.history;
  } else {
    return fallbackResponses.default;
  }
};

export { startChat, generateContent, generateFallbackResponse };