import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  MoreVertical, 
  MessageSquarePlus, 
  Send, 
  Paperclip, 
  Smile, 
  ArrowLeft,
  Factory,
  Users,
  TrendingUp,
  Heart,
  Settings,
  Cpu,
  Building,
  Zap
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format } from 'date-fns';
import { Contact, Message, ChatState, GameStats, Upgrade } from './types';
import { getChatResponse } from './services/gemini';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const INITIAL_CONTACTS: Contact[] = [
  {
    id: 'upgrades',
    name: 'שדרוגי מפעל',
    personality: 'מערכת ניהול שדרוגים',
    role: 'מערכת',
    avatar: 'https://picsum.photos/seed/settings/100/100',
    unreadCount: 0,
    lastMessage: 'הצץ בשדרוגים הזמינים',
    lastMessageTime: new Date(),
  },
  {
    id: '1',
    name: 'אבי מנהל ייצור',
    personality: 'מנהל ייצור קשוח אבל נאמן, דואג תמיד לעמידה בלוחות זמנים, מדבר קצר ולעניין.',
    role: 'מנהל ייצור',
    avatar: 'https://picsum.photos/seed/avi/100/100',
    unreadCount: 0,
    lastMessage: 'המשלוח יצא לדרך הבוקר.',
    lastMessageTime: new Date(),
  },
  {
    id: '2',
    name: 'דנה כספים',
    personality: 'מנהלת כספים מסודרת מאוד, דואגת לכל שקל, לפעמים קצת לחוצה מהוצאות.',
    role: 'מנהלת כספים',
    avatar: 'https://picsum.photos/seed/dana/100/100',
    unreadCount: 1,
    lastMessage: 'צריך לאשר את המשכורות של העובדים.',
    lastMessageTime: new Date(Date.now() - 3600000),
  }
];

const UPGRADES: Upgrade[] = [
  {
    id: 'u1',
    name: 'מכונות אוטומטיות',
    description: 'החלפת מכונות ישנות במכונות אוטומטיות מתקדמות.',
    cost: 250000,
    impact: { production: 15, revenue: 50000 },
    icon: 'Cpu'
  },
  {
    id: 'u2',
    name: 'הרחבת המבנה',
    description: 'הוספת קו ייצור חדש והרחבת שטח המפעל.',
    cost: 500000,
    impact: { production: 25, employees: 10 },
    icon: 'Building'
  },
  {
    id: 'u3',
    name: 'מערכת אנרגיה סולארית',
    description: 'התקנת פאנלים סולאריים להפחתת עלויות החשמל.',
    cost: 150000,
    impact: { revenue: 30000, morale: 5 },
    icon: 'Zap'
  },
  {
    id: 'u4',
    name: 'חדר אוכל משודרג',
    description: 'שיפור תנאי העובדים עם חדר אוכל חדש ומודרני.',
    cost: 80000,
    impact: { morale: 15 },
    icon: 'Heart'
  }
];

export default function App() {
  const [contacts, setContacts] = useState<Contact[]>(() => {
    const saved = localStorage.getItem('factory_contacts');
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed.map((c: any) => ({
        ...c,
        lastMessageTime: c.lastMessageTime ? new Date(c.lastMessageTime) : undefined
      }));
    }
    return INITIAL_CONTACTS;
  });
  
  const [activeContactId, setActiveContactId] = useState<string | null>(() => {
    return localStorage.getItem('factory_active_contact_id');
  });

  const [chats, setChats] = useState<ChatState>(() => {
    const saved = localStorage.getItem('factory_chats');
    if (saved) {
      const parsed = JSON.parse(saved);
      Object.keys(parsed).forEach(key => {
        parsed[key] = parsed[key].map((m: any) => ({
          ...m,
          timestamp: new Date(m.timestamp)
        }));
      });
      return parsed;
    }
    return {
      '1': [
        { id: 'm1', sender: 'ai', text: 'בוקר טוב בוס, המשלוח יצא לדרך הבוקר. הכל תקין במפעל.', timestamp: new Date(Date.now() - 7200000) }
      ],
      '2': [
        { id: 'm2', sender: 'ai', text: 'היי, מה קורה? צריך לאשר את המשכורות של העובדים עד סוף היום.', timestamp: new Date(Date.now() - 3600000) }
      ]
    };
  });

  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [newContactName, setNewContactName] = useState('');
  const [newContactPersonality, setNewContactPersonality] = useState('');
  
  const [stats, setStats] = useState<GameStats>(() => {
    const saved = localStorage.getItem('factory_stats');
    if (saved) return JSON.parse(saved);
    return {
      balance: 1250000,
      employees: 45,
      production: 85,
      morale: 92,
      hourlyIncome: 50000,
      hourlyExpenses: 15000
    };
  });

  const [purchasedUpgrades, setPurchasedUpgrades] = useState<string[]>(() => {
    const saved = localStorage.getItem('factory_upgrades');
    if (saved) return JSON.parse(saved);
    return [];
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeContact = contacts.find(c => c.id === activeContactId);
  const activeMessages = activeContactId ? chats[activeContactId] || [] : [];

  // Persistence: Save state to localStorage
  useEffect(() => {
    localStorage.setItem('factory_contacts', JSON.stringify(contacts));
  }, [contacts]);

  useEffect(() => {
    localStorage.setItem('factory_chats', JSON.stringify(chats));
  }, [chats]);

  useEffect(() => {
    localStorage.setItem('factory_stats', JSON.stringify(stats));
  }, [stats]);

  useEffect(() => {
    localStorage.setItem('factory_upgrades', JSON.stringify(purchasedUpgrades));
  }, [purchasedUpgrades]);

  useEffect(() => {
    if (activeContactId) {
      localStorage.setItem('factory_active_contact_id', activeContactId);
    } else {
      localStorage.removeItem('factory_active_contact_id');
    }
  }, [activeContactId]);

  // Game Loop: Periodic Income/Expenses
  useEffect(() => {
    const interval = setInterval(() => {
      setStats(prev => ({
        ...prev,
        balance: prev.balance + (prev.hourlyIncome * (prev.production / 100)) - prev.hourlyExpenses
      }));
    }, 5000); // Every 5 seconds
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages, isTyping]);

  const handleBuyUpgrade = (upgrade: Upgrade) => {
    if (stats.balance < upgrade.cost || purchasedUpgrades.includes(upgrade.id)) return;

    setStats(prev => ({
      ...prev,
      balance: prev.balance - upgrade.cost,
      hourlyIncome: prev.hourlyIncome + (upgrade.impact.revenue || 0),
      production: Math.min(100, prev.production + (upgrade.impact.production || 0)),
      morale: Math.min(100, prev.morale + (upgrade.impact.morale || 0)),
      employees: prev.employees + (upgrade.impact.employees || 0)
    }));

    setPurchasedUpgrades(prev => [...prev, upgrade.id]);
  };

  const handlePaySalaries = () => {
    const salaryCost = stats.employees * 5000;
    if (stats.balance < salaryCost) return;

    setStats(prev => ({
      ...prev,
      balance: prev.balance - salaryCost,
      morale: Math.min(100, prev.morale + 10)
    }));

    // Add a message to Dana's chat
    const msg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: `אישרתי את תשלום המשכורות בסך ₪${salaryCost.toLocaleString()}.`,
      timestamp: new Date()
    };

    setChats(prev => ({
      ...prev,
      ['2']: [...(prev['2'] || []), msg]
    }));

    // AI Response from Dana
    setTimeout(async () => {
      setIsTyping(true);
      const response = await getChatResponse(
        contacts.find(c => c.id === '2')?.personality || '',
        chats['2'] || [],
        msg.text
      );
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: response,
        timestamp: new Date()
      };
      setChats(prev => ({
        ...prev,
        ['2']: [...(prev['2'] || []), aiMsg]
      }));
      setIsTyping(false);
    }, 1000);
  };

  const handleResetGame = () => {
    if (window.confirm('האם אתה בטוח שברצונך לאפס את המשחק? כל ההתקדמות תימחק.')) {
      localStorage.clear();
      window.location.reload();
    }
  };

  const renderUpgradeIcon = (iconName: string) => {
    switch (iconName) {
      case 'Cpu': return <Cpu size={24} />;
      case 'Building': return <Building size={24} />;
      case 'Zap': return <Zap size={24} />;
      case 'Heart': return <Heart size={24} />;
      default: return <Settings size={24} />;
    }
  };

  const handleSendMessage = async () => {
    if (!inputText.trim() || !activeContactId || !activeContact) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: inputText,
      timestamp: new Date()
    };

    setChats(prev => ({
      ...prev,
      [activeContactId]: [...(prev[activeContactId] || []), userMsg]
    }));
    setInputText('');
    setIsTyping(true);

    // Update last message in contact list
    setContacts(prev => prev.map(c => 
      c.id === activeContactId 
        ? { ...c, lastMessage: inputText, lastMessageTime: new Date() } 
        : c
    ));

    const responseText = await getChatResponse(
      activeContact.personality,
      activeMessages,
      inputText
    );

    const aiMsg: Message = {
      id: (Date.now() + 1).toString(),
      sender: 'ai',
      text: responseText,
      timestamp: new Date()
    };

    setChats(prev => ({
      ...prev,
      [activeContactId]: [...(prev[activeContactId] || []), aiMsg]
    }));
    setIsTyping(false);

    // Update last message in contact list again
    setContacts(prev => prev.map(c => 
      c.id === activeContactId 
        ? { ...c, lastMessage: responseText, lastMessageTime: new Date() } 
        : c
    ));
  };

  const handleCreateChat = () => {
    if (!newContactName || !newContactPersonality) return;

    const newContact: Contact = {
      id: Date.now().toString(),
      name: newContactName,
      personality: newContactPersonality,
      role: 'איש קשר חדש',
      avatar: `https://picsum.photos/seed/${newContactName}/100/100`,
      unreadCount: 0,
      lastMessage: 'התחל שיחה חדשה',
      lastMessageTime: new Date(),
    };

    setContacts(prev => [newContact, ...prev]);
    setChats(prev => ({ ...prev, [newContact.id]: [] }));
    setActiveContactId(newContact.id);
    setShowNewChatModal(false);
    setNewContactName('');
    setNewContactPersonality('');
  };

  return (
    <div className="flex h-screen w-full bg-gray-100 font-sans overflow-hidden" dir="rtl">
      {/* Sidebar */}
      <div className={cn(
        "w-full md:w-[400px] border-l border-gray-300 bg-white flex flex-col transition-all duration-300",
        activeContactId ? "hidden md:flex" : "flex"
      )}>
        {/* Sidebar Header */}
        <div className="bg-[#f0f2f5] p-3 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <img src="https://picsum.photos/seed/boss/100/100" className="w-10 h-10 rounded-full" alt="Profile" referrerPolicy="no-referrer" />
            <div className="flex flex-col">
              <span className="font-semibold text-sm">הבוס הגדול</span>
              <span className="text-[10px] text-gray-500">מנהל המפעל</span>
            </div>
          </div>
          <div className="flex gap-4 text-gray-600">
            <button 
              onClick={handleResetGame}
              title="אפס משחק"
              className="hover:bg-red-100 text-red-500 p-2 rounded-full transition-colors"
            >
              <ArrowLeft size={20} className="rotate-180" />
            </button>
            <button onClick={() => setShowNewChatModal(true)} className="hover:bg-gray-200 p-2 rounded-full transition-colors">
              <MessageSquarePlus size={20} />
            </button>
            <button className="hover:bg-gray-200 p-2 rounded-full transition-colors">
              <MoreVertical size={20} />
            </button>
          </div>
        </div>

        {/* Stats Bar */}
        <div className="bg-whatsapp-teal text-white p-3 grid grid-cols-4 gap-1 text-center text-[10px]">
          <div className="flex flex-col items-center">
            <TrendingUp size={14} className="mb-1" />
            <div className="flex flex-col">
              <span className="font-bold">₪{(stats.balance / 1000000).toFixed(2)}M</span>
              <span className="text-[8px] opacity-80">מאזן</span>
            </div>
          </div>
          <div className="flex flex-col items-center">
            <Users size={14} className="mb-1" />
            <div className="flex flex-col">
              <span className="font-bold">{stats.employees}</span>
              <span className="text-[8px] opacity-80">עובדים</span>
            </div>
          </div>
          <div className="flex flex-col items-center">
            <Factory size={14} className="mb-1" />
            <div className="flex flex-col">
              <span className="font-bold">{stats.production}%</span>
              <span className="text-[8px] opacity-80">תפוקה</span>
            </div>
          </div>
          <div className="flex flex-col items-center">
            <Heart size={14} className="mb-1" />
            <div className="flex flex-col">
              <span className="font-bold">{stats.morale}%</span>
              <span className="text-[8px] opacity-80">מורל</span>
            </div>
          </div>
        </div>

        {/* Financial Details */}
        <div className="bg-[#075E54] text-white/90 px-3 py-1 flex justify-between text-[9px] border-t border-white/10">
          <span>הכנסות: +₪{(stats.hourlyIncome * (stats.production / 100)).toLocaleString()}</span>
          <span>הוצאות: -₪{stats.hourlyExpenses.toLocaleString()}</span>
        </div>

        {/* Search */}
        <div className="p-2 bg-white">
          <div className="bg-[#f0f2f5] flex items-center px-3 py-1.5 rounded-lg gap-4">
            <Search size={18} className="text-gray-500" />
            <input 
              type="text" 
              placeholder="חפש או התחל צ'אט חדש" 
              className="bg-transparent border-none outline-none text-sm w-full"
            />
          </div>
        </div>

        {/* Contact List */}
        <div className="flex-1 overflow-y-auto">
          {contacts.map(contact => (
            <div 
              key={contact.id}
              onClick={() => setActiveContactId(contact.id)}
              className={cn(
                "flex items-center gap-3 p-3 cursor-pointer border-b border-gray-100 transition-colors",
                activeContactId === contact.id ? "bg-[#f0f2f5]" : "hover:bg-[#f5f6f6]"
              )}
            >
              <img src={contact.avatar} className="w-12 h-12 rounded-full" alt={contact.name} referrerPolicy="no-referrer" />
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center mb-0.5">
                  <span className="font-semibold text-base truncate">{contact.name}</span>
                  <span className="text-[10px] text-gray-500">
                    {contact.lastMessageTime ? format(contact.lastMessageTime, 'HH:mm') : ''}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-sm text-gray-500 truncate">{contact.lastMessage}</p>
                  {contact.unreadCount > 0 && (
                    <span className="bg-whatsapp-light text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                      {contact.unreadCount}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className={cn(
        "flex-1 flex flex-col bg-whatsapp-chat-bg relative",
        !activeContactId ? "hidden md:flex items-center justify-center bg-[#f8f9fa]" : "flex"
      )}>
        {!activeContactId ? (
          <div className="text-center max-w-md px-6">
            <div className="w-64 h-64 mx-auto mb-8 bg-gray-200 rounded-full flex items-center justify-center">
              <Factory size={100} className="text-gray-400" />
            </div>
            <h1 className="text-3xl font-light text-gray-600 mb-4">מפעל הטייקון שלי</h1>
            <p className="text-gray-500 text-sm leading-relaxed">
              נהל את המפעל שלך דרך הודעות וואטסאפ. דבר עם המנהלים שלך, קבל החלטות והגדל את האימפריה שלך.
            </p>
            <div className="mt-8 pt-8 border-t border-gray-300 flex items-center justify-center gap-2 text-gray-400 text-xs">
              <span>מופעל על ידי בינה מלאכותית</span>
            </div>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="bg-[#f0f2f5] p-3 flex justify-between items-center border-r border-gray-300">
              <div className="flex items-center gap-3">
                <button onClick={() => setActiveContactId(null)} className="md:hidden text-gray-600">
                  <ArrowLeft size={24} />
                </button>
                <img src={activeContact?.avatar} className="w-10 h-10 rounded-full" alt={activeContact?.name} referrerPolicy="no-referrer" />
                <div className="flex flex-col">
                  <span className="font-semibold text-sm">{activeContact?.name}</span>
                  <span className="text-[10px] text-gray-500">{activeContact?.role}</span>
                </div>
              </div>
              <div className="flex items-center gap-4 text-gray-600">
                {activeContactId === '2' && (
                  <button 
                    onClick={handlePaySalaries}
                    className="bg-whatsapp-light text-white text-[10px] px-3 py-1 rounded-full font-bold hover:bg-opacity-90 transition-all shadow-sm"
                  >
                    שלם משכורות (₪{(stats.employees * 5000).toLocaleString()})
                  </button>
                )}
                <Search size={20} />
                <MoreVertical size={20} />
              </div>
            </div>

            {activeContactId === 'upgrades' ? (
              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50">
                <h2 className="text-xl font-bold text-gray-800 mb-6">שדרוגי מפעל זמינים</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {UPGRADES.map(upgrade => {
                    const isPurchased = purchasedUpgrades.includes(upgrade.id);
                    const canAfford = stats.balance >= upgrade.cost;
                    
                    return (
                      <div 
                        key={upgrade.id}
                        className={cn(
                          "bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex flex-col justify-between transition-all",
                          isPurchased ? "opacity-75 bg-green-50 border-green-200" : "hover:shadow-md"
                        )}
                      >
                        <div className="flex items-start gap-4 mb-4">
                          <div className={cn(
                            "p-3 rounded-lg",
                            isPurchased ? "bg-green-100 text-green-600" : "bg-whatsapp-teal/10 text-whatsapp-teal"
                          )}>
                            {renderUpgradeIcon(upgrade.icon)}
                          </div>
                          <div>
                            <h3 className="font-bold text-gray-900">{upgrade.name}</h3>
                            <p className="text-sm text-gray-500">{upgrade.description}</p>
                          </div>
                        </div>
                        
                        <div className="space-y-2 mb-4">
                          <div className="flex justify-between text-xs">
                            <span className="text-gray-500">עלות:</span>
                            <span className="font-bold text-gray-900">₪{upgrade.cost.toLocaleString()}</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {upgrade.impact.production && (
                              <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-[10px] font-bold">
                                +{upgrade.impact.production}% תפוקה
                              </span>
                            )}
                            {upgrade.impact.revenue && (
                              <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-bold">
                                +₪{upgrade.impact.revenue.toLocaleString()} הכנסה
                              </span>
                            )}
                            {upgrade.impact.morale && (
                              <span className="bg-pink-100 text-pink-700 px-2 py-0.5 rounded text-[10px] font-bold">
                                +{upgrade.impact.morale}% מורל
                              </span>
                            )}
                            {upgrade.impact.employees && (
                              <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded text-[10px] font-bold">
                                +{upgrade.impact.employees} עובדים
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          onClick={() => handleBuyUpgrade(upgrade)}
                          disabled={isPurchased || stats.balance < upgrade.cost}
                          className={cn(
                            "w-full py-2 rounded-lg font-bold text-sm transition-all",
                            isPurchased 
                              ? "bg-green-600 text-white cursor-default" 
                              : stats.balance >= upgrade.cost 
                                ? "bg-whatsapp-teal text-white hover:bg-opacity-90" 
                                : "bg-gray-200 text-gray-400 cursor-not-allowed"
                          )}
                        >
                          {isPurchased ? "נרכש" : stats.balance >= upgrade.cost ? "רכוש שדרוג" : "אין מספיק תקציב"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-[url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png')] bg-repeat">
                {activeMessages.map((msg) => (
                  <div 
                    key={msg.id}
                    className={cn(
                      "flex w-full mb-2",
                      msg.sender === 'user' ? "justify-start" : "justify-end"
                    )}
                  >
                    <div className={cn(
                      "max-w-[85%] md:max-w-[65%] p-2 rounded-lg shadow-sm relative",
                      msg.sender === 'user' ? "bg-[#dcf8c6] rounded-tr-none" : "bg-white rounded-tl-none"
                    )}>
                      <p className="text-sm text-gray-800 whitespace-pre-wrap">{msg.text}</p>
                      <div className="flex justify-end items-center gap-1 mt-1">
                        <span className="text-[9px] text-gray-500">{format(msg.timestamp, 'HH:mm')}</span>
                        {msg.sender === 'user' && <span className="text-blue-500 text-[10px]">✓✓</span>}
                      </div>
                    </div>
                  </div>
                ))}
                {isTyping && (
                  <div className="flex justify-end w-full mb-2">
                    <div className="bg-white p-3 rounded-lg rounded-tl-none shadow-sm">
                      <div className="flex gap-1">
                        <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1 }} className="w-1.5 h-1.5 bg-gray-400 rounded-full" />
                        <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1.5 h-1.5 bg-gray-400 rounded-full" />
                        <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1.5 h-1.5 bg-gray-400 rounded-full" />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}

            {/* Input Area */}
            {activeContactId !== 'upgrades' && (
              <div className="bg-[#f0f2f5] p-3 flex items-center gap-3">
                <button className="text-gray-500 hover:text-gray-700">
                  <Smile size={24} />
                </button>
                <button className="text-gray-500 hover:text-gray-700">
                  <Paperclip size={24} />
                </button>
                <div className="flex-1 bg-white rounded-lg px-3 py-2">
                  <input 
                    type="text" 
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="הקלד הודעה" 
                    className="w-full bg-transparent border-none outline-none text-sm"
                  />
                </div>
                <button 
                  onClick={handleSendMessage}
                  disabled={!inputText.trim() || isTyping}
                  className={cn(
                    "p-2 rounded-full transition-colors",
                    inputText.trim() ? "bg-whatsapp-teal text-white" : "text-gray-500"
                  )}
                >
                  <Send size={20} />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* New Chat Modal */}
      <AnimatePresence>
        {showNewChatModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
            >
              <div className="bg-whatsapp-teal p-6 text-white text-center">
                <MessageSquarePlus size={48} className="mx-auto mb-4" />
                <h2 className="text-2xl font-bold">הוסף איש קשר חדש</h2>
                <p className="text-white/80 text-sm">צור דמות חדשה למפעל שלך</p>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">שם איש הקשר</label>
                  <input 
                    type="text" 
                    value={newContactName}
                    onChange={(e) => setNewContactName(e.target.value)}
                    placeholder="למשל: יוסי המחסנאי"
                    className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-whatsapp-teal outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">אישיות ותפקיד</label>
                  <textarea 
                    value={newContactPersonality}
                    onChange={(e) => setNewContactPersonality(e.target.value)}
                    placeholder="תאר איך הדמות צריכה להתנהג..."
                    rows={4}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-whatsapp-teal outline-none transition-all resize-none"
                  />
                </div>
                <div className="flex gap-3 pt-2">
                  <button 
                    onClick={() => setShowNewChatModal(false)}
                    className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-gray-600 font-semibold hover:bg-gray-50 transition-colors"
                  >
                    ביטול
                  </button>
                  <button 
                    onClick={handleCreateChat}
                    disabled={!newContactName || !newContactPersonality}
                    className="flex-1 px-4 py-2 bg-whatsapp-teal text-white rounded-lg font-semibold hover:bg-opacity-90 transition-colors disabled:opacity-50"
                  >
                    צור צ'אט
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
