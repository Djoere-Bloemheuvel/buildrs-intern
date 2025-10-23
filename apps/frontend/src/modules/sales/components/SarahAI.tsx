import React, { useState, useEffect, useRef } from 'react';
import { 
  Bot, 
  Send, 
  X, 
  Zap, 
  Target, 
  Users, 
  Calendar,
  Mail,
  Phone,
  MessageCircle,
  Lightbulb,
  TrendingUp,
  CheckCircle,
  Clock,
  FileText,
  Sparkles,
  Minimize2
} from 'lucide-react';
import { 
  Button, 
  Input, 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle,
  Badge,
  ScrollArea,
  useToast
} from '@newbuildrs/ui';
import { salesService } from '../../../services/sales';

interface SarahAIProps {
  clientId: string;
  currentView: string;
  onClose: () => void;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  suggestions?: Array<{
    type: 'action' | 'insight' | 'question';
    title: string;
    description: string;
    action?: () => void;
  }>;
}

interface QuickAction {
  icon: React.ComponentType<any>;
  label: string;
  description: string;
  prompt: string;
  color: string;
}

export const SarahAI: React.FC<SarahAIProps> = ({ clientId, currentView, onClose }) => {
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const quickActions: QuickAction[] = [
    {
      icon: Target,
      label: 'Deal Analyse',
      description: 'Analyseer huidige deals en geef aanbevelingen',
      prompt: 'Analyseer mijn huidige deals en geef aanbevelingen voor het verbeteren van de conversie rate.',
      color: 'text-blue-600 bg-blue-50'
    },
    {
      icon: Users,
      label: 'Contact Inzichten',
      description: 'Krijg inzichten over contacten en engagement',
      prompt: 'Geef me inzichten over mijn contacten en hun engagement levels. Welke contacten hebben de meeste aandacht nodig?',
      color: 'text-green-600 bg-green-50'
    },
    {
      icon: Calendar,
      label: 'Meeting Prep',
      description: 'Bereid komende meetings voor met AI',
      prompt: 'Help me voorbereiden op mijn komende meetings. Wat zijn de belangrijkste punten om te bespreken?',
      color: 'text-purple-600 bg-purple-50'
    },
    {
      icon: TrendingUp,
      label: 'Performance Review',
      description: 'Analyseer sales performance en trends',
      prompt: 'Analyseer mijn sales performance van de afgelopen maand. Wat zijn de belangrijkste trends en verbeterpunten?',
      color: 'text-orange-600 bg-orange-50'
    }
  ];

  // Initialize with welcome message
  useEffect(() => {
    const welcomeMessage: Message = {
      id: '1',
      role: 'assistant',
      content: `Hoi! Ik ben SARAH, je AI sales assistent. Ik help je met het optimaliseren van je sales processen, het analyseren van je pipeline, en het geven van actionable insights.

Je kijkt momenteel naar de **${getViewDisplayName(currentView)}** sectie. Waar kan ik je mee helpen?`,
      timestamp: new Date(),
      suggestions: [
        {
          type: 'action',
          title: 'Deals analyseren',
          description: 'Krijg inzichten in je huidige pipeline',
          action: () => handleQuickAction('Analyseer mijn huidige deals en pipeline. Wat zijn de belangrijkste verbeterpunten?')
        },
        {
          type: 'insight',
          title: 'Task suggesties',
          description: 'Laat AI taken voorstellen voor vandaag',
          action: () => handleQuickAction('Welke taken moet ik vandaag prioriteren voor de beste sales resultaten?')
        },
        {
          type: 'question',
          title: 'Performance vraag',
          description: 'Stel een vraag over je prestaties',
          action: () => handleQuickAction('Hoe presteren mijn sales activiteiten vergeleken met vorige maand?')
        }
      ]
    };
    setMessages([welcomeMessage]);
  }, [currentView]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const getViewDisplayName = (view: string) => {
    switch (view) {
      case 'overview': return 'Overzicht Dashboard';
      case 'pipeline': return 'Pipeline Board';
      case 'contacts': return 'Contacten Manager';
      case 'tasks': return 'Taken Center';
      case 'meetings': return 'Meetings Planner';
      case 'insights': return 'Analytics Dashboard';
      default: return view;
    }
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsTyping(true);

    // Simulate AI processing delay
    setTimeout(() => {
      const aiResponse = generateAIResponse(inputValue, currentView);
      setMessages(prev => [...prev, aiResponse]);
      setIsTyping(false);
    }, 1500);
  };

  const handleQuickAction = (prompt: string) => {
    setInputValue(prompt);
    setTimeout(() => handleSendMessage(), 100);
  };

  const generateAIResponse = (input: string, view: string): Message => {
    // Simulate AI response generation based on input and current view
    const responses = {
      deals: [
        "Ik zie dat je 23 actieve deals hebt met een totale waarde van €142.000. Je 'Proposal' stage heeft een hoge conversie van 78%, maar deals blijven te lang in 'Qualified' hangen. Ik raad aan om:",
        "- Follow-up calls in te plannen voor alle deals ouder dan 7 dagen in Qualified",
        "- Een automatische email sequence te starten voor warme leads",
        "- Focus te leggen op de top 5 deals met de hoogste waarde"
      ],
      contacts: [
        "Uit je contacten database zie ik enkele interessante patronen:",
        "- 12 contacten hebben een engagement score > 80% en zijn klaar voor direct contact",
        "- 34 contacten zijn inactief geworden (>30 dagen geen interactie)",
        "- LinkedIn outreach heeft 23% hogere response rate dan email voor jouw audience"
      ],
      tasks: [
        "Op basis van je huidige pipeline en activiteiten stel ik de volgende taken voor vandaag voor:",
        "1. Follow-up call met Sarah Johnson (Deal: €15k, in Proposal stage sinds 5 dagen)",
        "2. LinkedIn bericht naar 3 warm leads uit de automotive sector",
        "3. Meeting prep voor morgen: TechCorp presentation (€25k opportunity)"
      ],
      performance: [
        "Je sales performance van afgelopen maand:",
        "✅ 127% van je target behaald - geweldig!",
        "📈 Conversie rate gestegen van 23% naar 28%",
        "⚠️ Gemiddelde deal cyclus 3 dagen langer geworden",
        "💡 Suggestie: Implementeer een urgency strategy in je proposals"
      ]
    };

    // Simple keyword matching for demo
    let responseKey = 'deals';
    if (input.toLowerCase().includes('contact') || input.toLowerCase().includes('engagement')) {
      responseKey = 'contacts';
    } else if (input.toLowerCase().includes('task') || input.toLowerCase().includes('priorit')) {
      responseKey = 'tasks';
    } else if (input.toLowerCase().includes('performance') || input.toLowerCase().includes('prestatie')) {
      responseKey = 'performance';
    }

    const responseLines = responses[responseKey as keyof typeof responses];
    const content = responseLines.join('\n\n');

    return {
      id: Date.now().toString(),
      role: 'assistant',
      content,
      timestamp: new Date(),
      suggestions: [
        {
          type: 'action',
          title: 'Implementeer suggestie',
          description: 'Zet de aanbeveling om in concrete acties',
          action: () => toast({ title: 'Acties aangemaakt', description: 'AI heeft taken toegevoegd aan je todo lijst' })
        },
        {
          type: 'insight',
          title: 'Meer details',
          description: 'Krijg diepere analyse van deze data',
          action: () => handleQuickAction('Geef me meer gedetailleerde analyse over deze punten')
        },
        {
          type: 'question',
          title: 'Volgende stappen',
          description: 'Vraag om concrete next steps',
          action: () => handleQuickAction('Wat zijn de concrete volgende stappen om deze aanbevelingen te implementeren?')
        }
      ]
    };
  };

  if (isMinimized) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <Button
          onClick={() => setIsMinimized(false)}
          className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg"
        >
          <Bot className="h-4 w-4" />
          SARAH AI
          <Badge variant="secondary" className="ml-1">1</Badge>
        </Button>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-background border-l border-border">
      {/* Header */}
      <div className="p-4 border-b border-border bg-muted/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Bot className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">SARAH AI</h3>
              <p className="text-xs text-muted-foreground">Sales Assistant</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMinimized(true)}
              className="h-8 w-8 p-0"
            >
              <Minimize2 className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {messages.map((message) => (
            <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] space-y-2 ${message.role === 'user' ? 'order-2' : 'order-1'}`}>
                <div className={`
                  p-3 rounded-lg ${
                    message.role === 'user' 
                      ? 'bg-primary text-primary-foreground' 
                      : 'bg-muted'
                  }
                `}>
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                </div>
                
                {/* Suggestions */}
                {message.suggestions && (
                  <div className="space-y-2">
                    {message.suggestions.map((suggestion, index) => (
                      <button
                        key={index}
                        onClick={suggestion.action}
                        className="w-full p-2 text-left text-xs bg-background border border-border rounded-md hover:bg-muted transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          {suggestion.type === 'action' && <Zap className="h-3 w-3 text-orange-600" />}
                          {suggestion.type === 'insight' && <Lightbulb className="h-3 w-3 text-yellow-600" />}
                          {suggestion.type === 'question' && <MessageCircle className="h-3 w-3 text-blue-600" />}
                          <span className="font-medium">{suggestion.title}</span>
                        </div>
                        <p className="text-muted-foreground mt-1">{suggestion.description}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              
              {/* Avatar */}
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                message.role === 'user' 
                  ? 'order-1 ml-2 bg-primary text-primary-foreground' 
                  : 'order-2 mr-2 bg-muted'
              }`}>
                {message.role === 'user' ? (
                  <span className="text-xs font-medium">U</span>
                ) : (
                  <Bot className="h-4 w-4" />
                )}
              </div>
            </div>
          ))}
          
          {/* Typing Indicator */}
          {isTyping && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="bg-muted p-3 rounded-lg">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Quick Actions */}
      {messages.length <= 1 && (
        <div className="p-4 border-t border-border">
          <h4 className="text-sm font-medium text-foreground mb-3">Snelle Acties</h4>
          <div className="grid grid-cols-2 gap-2">
            {quickActions.map((action, index) => (
              <button
                key={index}
                onClick={() => handleQuickAction(action.prompt)}
                className="p-3 text-left bg-background border border-border rounded-lg hover:bg-muted transition-colors"
              >
                <div className={`w-6 h-6 rounded-md flex items-center justify-center mb-2 ${action.color}`}>
                  <action.icon className="h-3 w-3" />
                </div>
                <p className="text-xs font-medium text-foreground">{action.label}</p>
                <p className="text-xs text-muted-foreground">{action.description}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="p-4 border-t border-border">
        <div className="flex gap-2">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Vraag SARAH alles over je sales..."
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
            className="flex-1"
          />
          <Button 
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || isTyping}
            size="sm"
            className="px-3"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
          <Sparkles className="h-3 w-3" />
          AI-powered sales assistant voor {getViewDisplayName(currentView)}
        </p>
      </div>
    </div>
  );
};