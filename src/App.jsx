import { useState, useRef, useEffect } from 'react';
import { callGeminiWithRotation, speakText } from './api';

const VOICE_ID = "iP95p4xoKVk53GoZ742B"; 

function App() {
  const [messages, setMessages] = useState([
    { role: 'assistant', text: 'Hello! I am your AI assistant. Configure your API keys to start chatting.' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isListening, setIsListening] = useState(false);

  const [elevenLabsKey, setElevenLabsKey] = useState(() => localStorage.getItem('elevenLabsKey') || '');
  const [geminiKeys, setGeminiKeys] = useState(() => {
    const saved = localStorage.getItem('geminiKeys');
    return saved ? JSON.parse(saved) : [''];
  });
  const [currentKeyIndex, setCurrentKeyIndex] = useState(0);

  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);

  // Refs to hold latest state for event listeners
  const geminiKeysRef = useRef(geminiKeys);
  const currentKeyIndexRef = useRef(currentKeyIndex);
  const elevenLabsKeyRef = useRef(elevenLabsKey);
  const isLoadingRef = useRef(isLoading);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  //keyyy save krooooooooooo localy
  useEffect(() => {
    localStorage.setItem('elevenLabsKey', elevenLabsKey);
    elevenLabsKeyRef.current = elevenLabsKey;
  }, [elevenLabsKey]);

  useEffect(() => {
    localStorage.setItem('geminiKeys', JSON.stringify(geminiKeys));
    geminiKeysRef.current = geminiKeys;
  }, [geminiKeys]);

  useEffect(() => {
    currentKeyIndexRef.current = currentKeyIndex;
  }, [currentKeyIndex]);

  useEffect(() => {
    isLoadingRef.current = isLoading;
  }, [isLoading]);

  // Speech Recognition logiiiiic likhooooo
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition(); 
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onstart = () => {
        setIsListening(true);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        
        //auto call kroooooooooooooo
        if (transcript.trim()) {
           handleVoiceSend(transcript);
        }
      };

      recognitionRef.current.onerror = (event) => {
        console.error("Speech recognition error", event.error);
        setIsListening(false);
      };
    }
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Handlers
  const handleAddKey = () => {
    setGeminiKeys([...geminiKeys, '']);
  };

  const handleRemoveKey = (index) => {
    const newKeys = geminiKeys.filter((_, i) => i !== index);
    setGeminiKeys(newKeys.length ? newKeys : ['']); // Keep at least one
    if (currentKeyIndex >= newKeys.length) {
        setCurrentKeyIndex(0);
    }
  };

  const handleKeyChange = (index, value) => {
    const newKeys = [...geminiKeys];
    newKeys[index] = value;
    setGeminiKeys(newKeys);
  };

  const handleVoiceStart = () => {
    if (recognitionRef.current && !isListening) {
      recognitionRef.current.start();
    } else if (isListening) {
      recognitionRef.current.stop();
    } else {
        alert("Speech Recognition not supported in this browser.");
    }
  };

  //  for voice sending  
  const handleVoiceSend = async (text) => {
      if (isLoadingRef.current) return;
      
      const userMessage = { role: 'user', text };
      setMessages(prev => [...prev, userMessage]);
      setInput('');
      setIsLoading(true);

      try {using
        // Use REFS for latest keys
        const keys = geminiKeysRef.current;
        const index = currentKeyIndexRef.current;

        const { text: resultText, usedIndex } = await callGeminiWithRotation(userMessage.text, keys, index);
        
        if (usedIndex !== index) {
            setCurrentKeyIndex(usedIndex);
        }

        const botMessage = { role: 'assistant', text: resultText };
        setMessages(prev => [...prev, botMessage]);

        const ttsKey = elevenLabsKeyRef.current;
        if (ttsKey) {
            await speakText(resultText, ttsKey, VOICE_ID);
        } else {
            console.warn("No ElevenLabs key for TTS");
        }

      } catch (error) {
        setMessages(prev => [...prev, { role: 'assistant', text: `Error: ${error.message}` }]);
      } finally {
        setIsLoading(false);
      }
  };

  // for Enter btnnnn
  const handleSend = async (manualText = null) => {
    const textToSend = manualText || input;
    if (!textToSend.trim()) return;
    if (isLoading) return;

    const userMessage = { role: 'user', text: textToSend };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const { text, usedIndex } = await callGeminiWithRotation(userMessage.text, geminiKeys, currentKeyIndex);
      
      if (usedIndex !== currentKeyIndex) {
        setCurrentKeyIndex(usedIndex);
      }

      const botMessage = { role: 'assistant', text };
      setMessages(prev => [...prev, botMessage]);

      if (elevenLabsKey) {
        await speakText(text, elevenLabsKey, VOICE_ID);
      } else {
         console.warn("No ElevenLabs key provided for TTS.");
      }

    } catch (error) {
      setMessages(prev => [...prev, { role: 'assistant', text: `Error: ${error.message}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  //uiuiuiuiui
  return (
    <div className="flex h-screen bg-gray-900 text-gray-100 overflow-hidden font-sans">
      
      {/* Sidebar */}
      <div 
        className={`fixed inset-y-0 left-0 z-30 w-80 bg-gray-800 border-r border-gray-700 transform transition-transform duration-300 ease-in-out ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } md:relative md:translate-x-0`}
        // Allow pure toggle
        style={{ transform: isSidebarOpen ? 'translateX(0)' : 'translateX(-100%)' }}
      >
        <div className="flex flex-col h-full p-4">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500">
              Settings
            </h2>
            <button 
              onClick={() => setIsSidebarOpen(false)}
              className="md:hidden text-gray-400 hover:text-white"
            >
              ✕
            </button>
          </div>

          <div className="space-y-6 overflow-y-auto flex-1 custom-scrollbar">
            {/* ElevenLabs Section */}
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                ElevenLabs API Key
              </label>
              <input
                type="password"
                value={elevenLabsKey}
                onChange={(e) => setElevenLabsKey(e.target.value)}
                placeholder="xi-api-key..."
                className="w-full bg-gray-700 border border-gray-600 rounded p-2 text-sm focus:outline-none focus:border-blue-500 transition-colors"
              />
            </div>

            {/* Gemini Section */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-400">
                  Gemini API Keys
                </label>
                <span className="text-xs text-blue-400 bg-blue-400/10 px-2 py-0.5 rounded">
                  Using Key #{currentKeyIndex + 1}
                </span>
              </div>
              
              <div className="space-y-2">
                {geminiKeys.map((key, index) => (
                  <div key={index} className="flex gap-2">
                    <div className="relative flex-1">
                        <span className="absolute left-2 top-2 text-xs text-gray-500">#{index + 1}</span>
                        <input
                            type="password"
                            value={key}
                            onChange={(e) => handleKeyChange(index, e.target.value)}
                            placeholder="Gemini API Key"
                            className={`w-full bg-gray-700 border rounded p-2 pl-8 text-sm focus:outline-none transition-colors ${
                                index === currentKeyIndex 
                                ? 'border-blue-500 ring-1 ring-blue-500/20' 
                                : 'border-gray-600 focus:border-blue-500'
                            }`}
                        />
                    </div>
                    <button
                      onClick={() => handleRemoveKey(index)}
                      className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-400/10 rounded transition-colors"
                      title="Remove Key"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              <button
                onClick={handleAddKey}
                className="mt-3 w-full py-2 border border-dashed border-gray-600 text-gray-400 hover:text-blue-400 hover:border-blue-400 hover:bg-blue-400/5 rounded transition-all text-sm flex items-center justify-center gap-2"
              >
                <span>+</span> Add Another Key
              </button>
            </div>
          </div>
          
          <div className="mt-4 pt-4 border-t border-gray-700 text-xs text-gray-500 text-center">
            VoiceOF MVP
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className={`flex-1 flex flex-col h-full transition-all duration-300 ${isSidebarOpen ? 'ml-0 md:ml-0' : 'ml-0'}`}>
        {/* Header */}
        <header className="h-16 bg-gray-800/50 backdrop-blur border-b border-gray-700 flex items-center px-4 justify-between shrink-0">
          <div className="flex items-center gap-4">
            {!isSidebarOpen && (
              <button 
                onClick={() => setIsSidebarOpen(true)}
                className="text-gray-400 hover:text-white p-2 rounded hover:bg-gray-700 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            )}
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500">
              VoiceOF
            </h1>
          </div>
          <div className="text-sm text-gray-400">
            {isListening ? <span className="text-red-400 animate-pulse">Listening...</span> : (isLoading ? 'Thinking...' : 'Ready')}
          </div>
        </header>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
          {messages.map((msg, idx) => (
            <div 
              key={idx} 
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div 
                className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-sm ${
                  msg.role === 'user' 
                    ? 'bg-blue-600 text-white rounded-tr-none' 
                    : 'bg-gray-800 text-gray-200 border border-gray-700 rounded-tl-none'
                }`}
              >
                <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-gray-800/30 border-t border-gray-700">
          <div className="max-w-4xl mx-auto flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message..."
              disabled={isLoading || isListening}
              className="flex-1 bg-gray-700/50 border border-gray-600 rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder-gray-500 disabled:opacity-50"
            />
            
            {/* Voice Button */}
            <button
               onClick={handleVoiceStart}
               disabled={isLoading}
               className={`px-4 py-3 rounded-xl transition-colors flex items-center justify-center ${
                   isListening 
                   ? 'bg-red-500/20 text-red-500 border border-red-500/50 animate-pulse' 
                   : 'bg-gray-700 text-gray-300 hover:bg-gray-600 hover:text-white'
               }`}
               title="Toggle Voice Input"
            >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {isListening ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                  )}
                </svg>
            </button>

            <button
              onClick={() => handleSend()}
              disabled={isLoading || !input.trim()}
              className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-lg shadow-blue-500/20"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
