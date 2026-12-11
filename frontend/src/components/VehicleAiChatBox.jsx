import React, { useEffect, useState } from 'react';
import { askVehicleAssistant } from '../services/aiChatService';

const QUICK_QUESTIONS = [
  'What should I check next on my vehicle?',
  'How is my recent fuel and maintenance spending?',
  'What preventive maintenance should I plan next?',
];

const createWelcomeMessage = () => ({
  id: 'welcome',
  sender: 'ai',
  text: 'Hello! Ask me anything about your vehicle’s next service, mileage, fuel logs, or maintenance history.',
});

const VehicleAiChatBox = ({ vehicle, fuelLogs = [], maintenanceLogs = [] }) => {
  const [messages, setMessages] = useState([createWelcomeMessage()]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setMessages([createWelcomeMessage()]);
  }, [vehicle?.id]);

  const sendQuestion = async (questionText) => {
    const trimmed = (questionText || '').trim();
    if (!trimmed || sending) return;

    const userMsg = {
      id: `${Date.now()}-user`,
      sender: 'user',
      text: trimmed,
    };

    const previousMessages = messages;
    setMessages([...previousMessages, userMsg]);
    setInput('');
    setSending(true);

    try {
      const reply = await askVehicleAssistant({
        question: trimmed,
        vehicle,
        fuelLogs,
        maintenanceLogs,
        chatHistory: previousMessages,
      });

      setMessages((currentMessages) => [
        ...currentMessages,
        {
          id: `${Date.now()}-ai`,
          sender: 'ai',
          text: reply,
        },
      ]);
    } catch (error) {
      setMessages((currentMessages) => [
        ...currentMessages,
        {
          id: `${Date.now()}-err`,
          sender: 'ai',
          text: error.message || 'Sorry, I could not connect to the AI assistant right now. Please check your network connection and try again.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendQuestion(input);
  };

  return (
    <div className="rounded-2xl border border-amber-400/35 bg-zinc-950 p-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-black text-amber-300 border border-amber-400/40">
            AI Customer Q&amp;A
          </span>
          <h3 className="text-lg font-bold text-white mt-1.5">
            Ask About Your Vehicle
          </h3>
        </div>
        <span className="text-xs text-zinc-400">
          {vehicle ? `${vehicle.make} ${vehicle.model}` : 'No vehicle selected'}
        </span>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {QUICK_QUESTIONS.map((question) => (
          <button
            key={question}
            type="button"
            disabled={sending || !vehicle}
            onClick={() => sendQuestion(question)}
            className="text-xs px-3 py-1.5 rounded-full bg-zinc-900 hover:bg-amber-400/10 text-white hover:text-amber-200 border border-amber-400/30 hover:border-amber-400/60 disabled:opacity-50 transition cursor-pointer"
          >
            {question}
          </button>
        ))}
      </div>

      <div
        aria-label="Conversation"
        aria-live="polite"
        className="h-64 overflow-y-auto rounded-xl bg-black border border-white/20 p-4 space-y-3 mb-4"
      >
        {messages.map((message) => {
          const isUser = message.sender === 'user';
          return (
            <div
              key={message.id}
              className={`flex ${isUser ? 'justify-end' : 'justify-start'} animate-fade-up`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                  isUser
                    ? 'gold-btn text-black font-medium rounded-br-sm'
                    : 'bg-zinc-900 text-white border border-zinc-800 rounded-bl-sm'
                }`}
              >
                {message.text}
              </div>
            </div>
          );
        })}

        {sending && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-sm bg-zinc-900 text-white border border-zinc-800 px-4 py-2.5 text-xs animate-pulse">
              AI is checking your vehicle records...
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2.5">
        <input
          type="text"
          aria-label="Ask about your vehicle"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          disabled={sending || !vehicle}
          placeholder={
            vehicle
              ? 'e.g., What should I check next on my vehicle?'
              : 'Add or select a vehicle first...'
          }
          className="flex-1 px-4 py-2.5 rounded-xl bg-black border border-white/20 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400/60 focus:ring-2 focus:ring-amber-400/20 transition"
        />
        <button
          type="submit"
          disabled={sending || !vehicle || !input.trim()}
          className="px-5 py-2.5 rounded-xl gold-btn disabled:opacity-50 text-sm font-bold text-black shadow-lg shadow-amber-500/20 transition cursor-pointer"
        >
          {sending ? 'Asking...' : 'Ask AI'}
        </button>
      </form>
    </div>
  );
};

export default VehicleAiChatBox;
