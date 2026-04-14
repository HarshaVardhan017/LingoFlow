/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Languages, 
  BookOpen, 
  MessageSquare, 
  Trophy, 
  ChevronRight, 
  Volume2, 
  Send, 
  Sparkles,
  RefreshCw,
  CheckCircle2,
  BrainCircuit
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { Language, LanguageCode, Lesson, ChatMessage, UserProgress } from './types';
import { geminiService } from './services/geminiService';

const LANGUAGES: Language[] = [
  { code: 'es', name: 'Spanish', flag: '🇪🇸' },
  { code: 'fr', name: 'French', flag: '🇫🇷' },
  { code: 'de', name: 'German', flag: '🇩🇪' },
  { code: 'it', name: 'Italian', flag: '🇮🇹' },
  { code: 'ja', name: 'Japanese', flag: '🇯🇵' },
  { code: 'ko', name: 'Korean', flag: '🇰🇷' },
  { code: 'zh', name: 'Chinese', flag: '🇨🇳' },
];

export default function App() {
  const [progress, setProgress] = useState<UserProgress>(() => {
    const saved = localStorage.getItem('lingoflow_progress');
    return saved ? JSON.parse(saved) : {
      currentLanguage: 'es',
      points: 0,
      completedLessons: []
    };
  });

  const [activeTab, setActiveTab] = useState('lessons');
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [isLoadingLesson, setIsLoadingLesson] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem('lingoflow_progress', JSON.stringify(progress));
  }, [progress]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  const handleLanguageChange = (code: LanguageCode) => {
    setProgress(prev => ({ ...prev, currentLanguage: code }));
    setCurrentLesson(null);
    setChatMessages([]);
  };

  const loadNewLesson = async () => {
    setIsLoadingLesson(true);
    try {
      const langName = LANGUAGES.find(l => l.code === progress.currentLanguage)?.name || 'Spanish';
      const lesson = await geminiService.generateLesson(langName, 'beginner');
      setCurrentLesson(lesson);
    } catch (error) {
      console.error('Failed to load lesson:', error);
    } finally {
      setIsLoadingLesson(false);
    }
  };

  const handleSendMessage = async () => {
    if (!userInput.trim()) return;

    const userMsg: ChatMessage = { role: 'user', content: userInput };
    setChatMessages(prev => [...prev, userMsg]);
    setUserInput('');
    setIsTyping(true);

    try {
      const langName = LANGUAGES.find(l => l.code === progress.currentLanguage)?.name || 'Spanish';
      const history = chatMessages.concat(userMsg).map(m => ({
        role: m.role,
        parts: [{ text: m.content }]
      }));
      
      const response = await geminiService.getChatResponse(history, langName);
      setChatMessages(prev => [...prev, { role: 'model', content: response }]);
    } catch (error) {
      console.error('Chat error:', error);
    } finally {
      setIsTyping(false);
    }
  };

  const completeLesson = () => {
    if (!currentLesson) return;
    setProgress(prev => ({
      ...prev,
      points: prev.points + 50,
      completedLessons: [...prev.completedLessons, currentLesson.id]
    }));
    setCurrentLesson(null);
    setActiveTab('dashboard');
  };

  const currentLang = LANGUAGES.find(l => l.code === progress.currentLanguage)!;

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans selection:bg-primary/20">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary/20">
              <Languages size={24} />
            </div>
            <h1 className="text-xl font-bold tracking-tight">LingoFlow</h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 bg-secondary px-3 py-1.5 rounded-full">
              <Trophy size={16} className="text-yellow-500" />
              <span className="text-sm font-semibold">{progress.points} pts</span>
            </div>
            
            <Select value={progress.currentLanguage} onValueChange={(v) => handleLanguageChange(v as LanguageCode)}>
              <SelectTrigger className="w-[140px] bg-white border-none shadow-sm">
                <SelectValue>
                  <div className="flex items-center gap-2">
                    <span>{currentLang.flag}</span>
                    <span>{currentLang.name}</span>
                  </div>
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map(lang => (
                  <SelectItem key={lang.code} value={lang.code}>
                    <div className="flex items-center gap-2">
                      <span>{lang.flag}</span>
                      <span>{lang.name}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
          <div className="flex justify-center">
            <TabsList className="bg-white p-1 shadow-sm border h-12">
              <TabsTrigger value="lessons" className="gap-2 px-6 data-[state=active]:bg-primary data-[state=active]:text-white transition-all">
                <BookOpen size={18} />
                <span>Lessons</span>
              </TabsTrigger>
              <TabsTrigger value="tutor" className="gap-2 px-6 data-[state=active]:bg-primary data-[state=active]:text-white transition-all">
                <MessageSquare size={18} />
                <span>AI Tutor</span>
              </TabsTrigger>
              <TabsTrigger value="dashboard" className="gap-2 px-6 data-[state=active]:bg-primary data-[state=active]:text-white transition-all">
                <Trophy size={18} />
                <span>Progress</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <AnimatePresence mode="wait">
            {/* Lessons Tab */}
            <TabsContent value="lessons" key="lessons">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="grid gap-6"
              >
                {!currentLesson ? (
                  <Card className="border-none shadow-xl bg-white overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 opacity-5">
                      <BrainCircuit size={200} />
                    </div>
                    <CardHeader className="text-center pt-12 pb-8">
                      <div className="mx-auto w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center text-primary mb-4">
                        <Sparkles size={32} />
                      </div>
                      <CardTitle className="text-3xl">Ready for a new lesson?</CardTitle>
                      <CardDescription className="text-lg max-w-md mx-auto">
                        Our AI will craft a personalized lesson in {currentLang.name} just for you.
                      </CardDescription>
                    </CardHeader>
                    <CardFooter className="justify-center pb-12">
                      <Button 
                        size="lg" 
                        onClick={loadNewLesson} 
                        disabled={isLoadingLesson}
                        className="h-14 px-8 text-lg rounded-full shadow-lg hover:shadow-primary/30 transition-all"
                      >
                        {isLoadingLesson ? (
                          <>
                            <RefreshCw className="mr-2 h-5 w-5 animate-spin" />
                            Crafting Lesson...
                          </>
                        ) : (
                          <>
                            Start Learning {currentLang.name}
                            <ChevronRight className="ml-2 h-5 w-5" />
                          </>
                        )}
                      </Button>
                    </CardFooter>
                  </Card>
                ) : (
                  <div className="grid md:grid-cols-3 gap-6">
                    <div className="md:col-span-2 space-y-6">
                      <Card className="border-none shadow-lg">
                        <CardHeader>
                          <div className="flex items-center justify-between mb-2">
                            <Badge variant="secondary" className="px-3 py-1 text-sm">Vocabulary & Phrases</Badge>
                            <span className="text-sm text-muted-foreground">Level: Beginner</span>
                          </div>
                          <CardTitle className="text-2xl">{currentLesson.title}</CardTitle>
                          <CardDescription>{currentLesson.description}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                          {currentLesson.vocab.map((item, idx) => (
                            <motion.div 
                              key={idx}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: idx * 0.1 }}
                              className="group p-4 rounded-xl border bg-slate-50/50 hover:bg-white hover:shadow-md transition-all border-transparent hover:border-primary/20"
                            >
                              <div className="flex justify-between items-start mb-2">
                                <div>
                                  <h3 className="text-xl font-bold text-primary">{item.word}</h3>
                                  {item.pronunciation && (
                                    <p className="text-sm text-muted-foreground italic">[{item.pronunciation}]</p>
                                  )}
                                </div>
                                <Button variant="ghost" size="icon" className="text-primary hover:bg-primary/10">
                                  <Volume2 size={20} />
                                </Button>
                              </div>
                              <p className="text-lg font-medium mb-2">{item.translation}</p>
                              <div className="p-3 bg-white rounded-lg border border-slate-100 italic text-sm text-muted-foreground">
                                "{item.example}"
                              </div>
                            </motion.div>
                          ))}
                        </CardContent>
                        <CardFooter>
                          <Button onClick={completeLesson} className="w-full h-12 text-lg rounded-xl">
                            Complete Lesson & Earn 50 XP
                          </Button>
                        </CardFooter>
                      </Card>
                    </div>

                    <div className="space-y-6">
                      <Card className="border-none shadow-lg bg-primary text-white">
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Sparkles size={20} />
                            Study Tip
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="text-primary-foreground/90 text-sm leading-relaxed">
                          Try saying the words out loud! Repetition is key to mastering the unique sounds of {currentLang.name}. 
                          Don't worry about being perfect yet.
                        </CardContent>
                      </Card>
                      
                      <Card className="border-none shadow-lg">
                        <CardHeader>
                          <CardTitle className="text-lg">Your Progress</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span>Daily Goal</span>
                              <span>{progress.completedLessons.length % 5}/5</span>
                            </div>
                            <Progress value={(progress.completedLessons.length % 5) * 20} className="h-2" />
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Complete 5 lessons to reach your daily milestone!
                          </p>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                )}
              </motion.div>
            </TabsContent>

            {/* AI Tutor Tab */}
            <TabsContent value="tutor" key="tutor">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="max-w-3xl mx-auto"
              >
                <Card className="border-none shadow-2xl h-[600px] flex flex-col overflow-hidden bg-white">
                  <CardHeader className="border-b bg-slate-50/50">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                          <BrainCircuit size={24} />
                        </div>
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                      </div>
                      <div>
                        <CardTitle className="text-lg">AI Language Tutor</CardTitle>
                        <CardDescription>Practicing {currentLang.name}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  
                  <ScrollArea className="flex-1 p-6">
                    <div className="space-y-6">
                      {chatMessages.length === 0 && (
                        <div className="text-center py-12 space-y-4">
                          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-400">
                            <MessageSquare size={32} />
                          </div>
                          <p className="text-muted-foreground">
                            Start a conversation! Try saying "Hello" or "How are you?" in {currentLang.name}.
                          </p>
                        </div>
                      )}
                      {chatMessages.map((msg, idx) => (
                        <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[80%] p-4 rounded-2xl shadow-sm ${
                            msg.role === 'user' 
                              ? 'bg-primary text-white rounded-tr-none' 
                              : 'bg-slate-100 text-[#1A1A1A] rounded-tl-none'
                          }`}>
                            <p className="text-sm md:text-base leading-relaxed">{msg.content}</p>
                          </div>
                        </div>
                      ))}
                      {isTyping && (
                        <div className="flex justify-start">
                          <div className="bg-slate-100 p-4 rounded-2xl rounded-tl-none flex gap-1">
                            <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1 }} className="w-1.5 h-1.5 bg-slate-400 rounded-full" />
                            <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1.5 h-1.5 bg-slate-400 rounded-full" />
                            <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1.5 h-1.5 bg-slate-400 rounded-full" />
                          </div>
                        </div>
                      )}
                      <div ref={scrollRef} />
                    </div>
                  </ScrollArea>

                  <CardFooter className="p-4 border-t bg-slate-50/50">
                    <form 
                      onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }}
                      className="flex w-full gap-2"
                    >
                      <Input 
                        placeholder={`Type in English or ${currentLang.name}...`}
                        value={userInput}
                        onChange={(e) => setUserInput(e.target.value)}
                        className="flex-1 h-12 bg-white border-slate-200 rounded-xl focus-visible:ring-primary"
                      />
                      <Button type="submit" size="icon" className="h-12 w-12 rounded-xl shadow-md" disabled={isTyping || !userInput.trim()}>
                        <Send size={20} />
                      </Button>
                    </form>
                  </CardFooter>
                </Card>
              </motion.div>
            </TabsContent>

            {/* Dashboard Tab */}
            <TabsContent value="dashboard" key="dashboard">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="grid md:grid-cols-3 gap-6"
              >
                <Card className="md:col-span-2 border-none shadow-lg overflow-hidden">
                  <CardHeader className="bg-primary text-white pb-8">
                    <CardTitle className="text-2xl">Learning Journey</CardTitle>
                    <CardDescription className="text-primary-foreground/80">You're making great progress in {currentLang.name}!</CardDescription>
                  </CardHeader>
                  <CardContent className="p-6 -mt-6">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      {[
                        { label: 'Total XP', value: progress.points, icon: Trophy, color: 'text-yellow-500' },
                        { label: 'Lessons', value: progress.completedLessons.length, icon: BookOpen, color: 'text-blue-500' },
                        { label: 'Streak', value: '1 Day', icon: Sparkles, color: 'text-orange-500' },
                        { label: 'Level', value: Math.floor(progress.points / 200) + 1, icon: BrainCircuit, color: 'text-purple-500' },
                      ].map((stat, i) => (
                        <Card key={i} className="border-none shadow-sm bg-slate-50 p-4 text-center">
                          <stat.icon className={`mx-auto mb-2 ${stat.color}`} size={24} />
                          <p className="text-2xl font-bold">{stat.value}</p>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">{stat.label}</p>
                        </Card>
                      ))}
                    </div>

                    <div className="mt-8 space-y-6">
                      <h3 className="font-bold text-lg">Recent Achievements</h3>
                      <div className="space-y-3">
                        {progress.completedLessons.length > 0 ? (
                          <div className="flex items-center gap-4 p-4 rounded-xl border bg-green-50/50 border-green-100">
                            <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center text-white">
                              <CheckCircle2 size={20} />
                            </div>
                            <div>
                              <p className="font-bold">First Step Taken</p>
                              <p className="text-sm text-muted-foreground">Completed your first lesson in {currentLang.name}.</p>
                            </div>
                          </div>
                        ) : (
                          <p className="text-center py-8 text-muted-foreground italic">
                            Complete your first lesson to unlock achievements!
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className="space-y-6">
                  <Card className="border-none shadow-lg">
                    <CardHeader>
                      <CardTitle>Language Mastery</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {LANGUAGES.slice(0, 3).map((lang, i) => (
                        <div key={i} className="space-y-2">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                              <span>{lang.flag}</span>
                              <span className="font-medium">{lang.name}</span>
                            </div>
                            <span className="text-xs font-bold text-muted-foreground">
                              {lang.code === progress.currentLanguage ? 'ACTIVE' : 'LOCKED'}
                            </span>
                          </div>
                          <Progress 
                            value={lang.code === progress.currentLanguage ? (progress.points % 200) / 2 : 0} 
                            className="h-1.5" 
                          />
                        </div>
                      ))}
                    </CardContent>
                    <CardFooter>
                      <Button variant="outline" className="w-full" onClick={() => setActiveTab('lessons')}>
                        Keep Learning
                      </Button>
                    </CardFooter>
                  </Card>
                </div>
              </motion.div>
            </TabsContent>
          </AnimatePresence>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="mt-auto py-12 border-t bg-white">
        <div className="container mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Languages className="text-primary" size={20} />
            <span className="font-bold">LingoFlow</span>
          </div>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Master any language with the power of AI. Personalized lessons, real-time feedback, and interactive practice.
          </p>
          <div className="mt-8 flex justify-center gap-6 text-sm text-muted-foreground">
            <a href="#" className="hover:text-primary transition-colors">Privacy</a>
            <a href="#" className="hover:text-primary transition-colors">Terms</a>
            <a href="#" className="hover:text-primary transition-colors">Support</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
