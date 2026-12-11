import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { askVehicleAssistant } from '../services/aiChatService';

const QUICK_QUESTIONS = [
  'What should I check next on my vehicle?',
  'How is my recent fuel and maintenance spending?',
  'When is my next tire rotation and service?',
];

const createWelcomeMessage = () => ({
  id: 'welcome',
  sender: 'ai',
  text: 'Hello! I am your Smart Vehicle Assistant. Ask me what to check next, view your fuel and maintenance costs, or check upcoming service milestones.',
});

const VehicleAiChatBox = ({ vehicle, fuelLogs = [], maintenanceLogs = [] }) => {
  const [messages, setMessages] = useState([createWelcomeMessage()]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setMessages([createWelcomeMessage()]);
  }, [vehicle?.id]);

  const sendQuestion = async (questionText) => {
    const trimmed = typeof questionText === 'string' ? questionText.trim() : '';
    if (!trimmed || sending) return;

    const userMessage = {
      id: `${Date.now()}-user`,
      sender: 'user',
      text: trimmed,
    };

    setMessages((currentMessages) => [...currentMessages, userMessage]);
    setInput('');
    setSending(true);

    try {
      const reply = await askVehicleAssistant({
        question: trimmed,
        vehicle,
        fuelLogs,
        maintenanceLogs,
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
          text: error.message || 'Unable to process your request right now. Please try again.',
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
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="rounded-3xl border border-amber-400/35 bg-zinc-950 p-6 shadow-2xl"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-300">
            Smart Assistant Module
          </span>
          <h3 className="mt-2 text-lg font-bold text-white">
            Ask About Your Vehicle
          </h3>
        </div>
        <span className="text-xs font-medium text-zinc-400">
          {vehicle ? `${vehicle.make} ${vehicle.model}` : 'No vehicle selected'}
        </span>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {QUICK_QUESTIONS.map((question) => (
          <button
            key={question}
            type="button"
            disabled={sending || !vehicle}
            onClick={() => sendQuestion(question)}
            className="cursor-pointer rounded-full border border-zinc-800 bg-zinc-900 px-3.5 py-1.5 text-xs text-zinc-200 transition hover:border-amber-400/40 hover:bg-zinc-800 hover:text-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {question}
          </button>
        ))}
      </div>

      <div
        aria-label="Conversation"
        aria-live="polite"
        className="mb-4 h-64 space-y-3 overflow-y-auto rounded-2xl border border-zinc-800 bg-black p-4"
      >
        {messages.map((message) => {
          const isUser = message.sender === 'user';
          return (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  isUser
                    ? 'gold-btn rounded-br-sm font-medium text-black'
                    : 'rounded-bl-sm border border-zinc-800 bg-zinc-900 text-white'
                }`}
              >
                {message.text}
              </div>
            </motion.div>
          );
        })}

        {sending && (
          <div className="flex justify-start">
            <div className="animate-pulse rounded-2xl rounded-bl-sm border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-xs text-amber-300">
              Analyzing your vehicle data...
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
          className="flex-1 rounded-xl border border-zinc-800 bg-black px-4 py-2.5 text-sm text-white transition placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
        />
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          type="submit"
          disabled={sending || !vehicle || !input.trim()}
          className="gold-btn cursor-pointer rounded-xl px-5 py-2.5 text-sm font-bold shadow-lg transition disabled:cursor-not-allowed disabled:opacity-40"
        >
          {sending ? 'Checking...' : 'Ask'}
        </motion.button>
      </form>
    </motion.div>
  );
};

export default VehicleAiChatBox;
