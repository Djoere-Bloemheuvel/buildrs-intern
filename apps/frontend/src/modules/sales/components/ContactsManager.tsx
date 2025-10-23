import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Plus, 
  Filter, 
  Mail, 
  Phone, 
  Building, 
  Calendar,
  MessageCircle,
  Star,
  MoreVertical,
  User,
  Tag,
  TrendingUp,
  Clock,
  Linkedin,
  ExternalLink
} from 'lucide-react';
import { 
  Button, 
  Input, 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle,
  Badge,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  useToast
} from '@newbuildrs/ui';
import { salesService, type Contact } from '../../../services/sales';

interface ContactsManagerProps {
  clientId: string;
  searchQuery?: string;
}

export const ContactsManager: React.FC<ContactsManagerProps> = ({ 
  clientId, 
  searchQuery = '' 
}) => {
  const { toast } = useToast();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [localSearchQuery, setLocalSearchQuery] = useState(searchQuery);
  const [filterEngagement, setFilterEngagement] = useState<number>(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  useEffect(() => {
    setLocalSearchQuery(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    const loadContacts = async () => {
      try {
        setIsLoading(true);
        const contactsData = await salesService.getContacts(clientId, {
          search: localSearchQuery,
          engagementScore: filterEngagement,
          tags: selectedTags
        });
        setContacts(contactsData);
      } catch (error) {
        console.error('Failed to load contacts:', error);
        toast({
          title: 'Fout bij laden contacten',
          description: 'Er is een fout opgetreden bij het laden van de contacten',
          variant: 'destructive'
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (clientId) {
      loadContacts();
    }
  }, [clientId, localSearchQuery, filterEngagement, selectedTags, toast]);

  const getEngagementColor = (score: number) => {
    if (score >= 80) return 'bg-green-100 text-green-800 border-green-200';
    if (score >= 60) return 'bg-blue-100 text-blue-800 border-blue-200';
    if (score >= 40) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    if (score >= 20) return 'bg-orange-100 text-orange-800 border-orange-200';
    return 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getEngagementLabel = (score: number) => {
    if (score >= 80) return 'Zeer actief';
    if (score >= 60) return 'Actief';
    if (score >= 40) return 'Gemiddeld';
    if (score >= 20) return 'Laag';
    return 'Inactief';
  };

  const formatLastInteraction = (dateString?: string) => {
    if (!dateString) return 'Nog geen interactie';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Vandaag';
    if (diffDays === 1) return 'Gisteren';
    if (diffDays < 7) return `${diffDays} dagen geleden`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weken geleden`;
    return `${Math.floor(diffDays / 30)} maanden geleden`;
  };

  const handleCreateContact = () => {
    // This would open a modal or navigate to contact creation
    toast({
      title: 'Contact toevoegen',
      description: 'Contact toevoegen functie komt binnenkort beschikbaar',
    });
  };

  const handleContactAction = (contactId: string, action: string) => {
    console.log(`${action} action for contact:`, contactId);
    toast({
      title: `${action} gestart`,
      description: `${action} functie wordt uitgevoerd...`,
    });
  };

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header & Filters */}
      <div className="p-6 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="space-y-4">
          {/* Title and Create Button */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Contacten</h2>
              <p className="text-sm text-muted-foreground">
                {contacts.length} contacten • Unified contact & company management
              </p>
            </div>
            <Button onClick={handleCreateContact} className="gap-2">
              <Plus className="h-4 w-4" />
              Nieuw Contact
            </Button>
          </div>

          {/* Search and Filters */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Zoek op naam, email, bedrijf..."
                value={localSearchQuery}
                onChange={(e) => setLocalSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <select
                value={filterEngagement}
                onChange={(e) => setFilterEngagement(Number(e.target.value))}
                className="px-3 py-1.5 text-sm border border-border rounded-md bg-background text-foreground"
              >
                <option value={0}>Alle engagement scores</option>
                <option value={60}>Actief (60+)</option>
                <option value={80}>Zeer actief (80+)</option>
              </select>

              <Button
                variant={viewMode === 'grid' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('grid')}
              >
                Grid
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('list')}
              >
                Lijst
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Contact List/Grid */}
      <div className="flex-1 overflow-auto p-6">
        {contacts.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center space-y-4">
              <div className="text-6xl opacity-50">👥</div>
              <div>
                <h3 className="text-lg font-medium text-foreground">Geen contacten gevonden</h3>
                <p className="text-sm text-muted-foreground">
                  {localSearchQuery 
                    ? 'Probeer een andere zoekterm'
                    : 'Voeg je eerste contact toe om te beginnen'
                  }
                </p>
              </div>
              {!localSearchQuery && (
                <Button onClick={handleCreateContact} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Eerste Contact Toevoegen
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className={
            viewMode === 'grid' 
              ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'
              : 'space-y-3'
          }>
            {contacts.map((contact) => (
              <Card key={contact.id} className="group hover:shadow-md transition-shadow">
                <CardContent className={viewMode === 'grid' ? 'p-4' : 'p-4'}>
                  {viewMode === 'grid' ? (
                    // Grid View
                    <div className="space-y-3">
                      {/* Header */}
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                            <User className="h-5 w-5 text-primary" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-medium text-foreground truncate">
                              {contact.firstName} {contact.lastName}
                            </h3>
                            <p className="text-sm text-muted-foreground truncate">
                              {contact.jobTitle}
                            </p>
                          </div>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleContactAction(contact.id, 'Email')}>
                              <Mail className="h-4 w-4 mr-2" />
                              Email versturen
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleContactAction(contact.id, 'LinkedIn')}>
                              <Linkedin className="h-4 w-4 mr-2" />
                              LinkedIn bericht
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleContactAction(contact.id, 'Meeting')}>
                              <Calendar className="h-4 w-4 mr-2" />
                              Meeting plannen
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      {/* Company & Contact Info */}
                      <div className="space-y-2">
                        {contact.company && (
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Building className="h-3 w-3" />
                            <span className="truncate">{contact.company}</span>
                          </div>
                        )}
                        {contact.email && (
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Mail className="h-3 w-3" />
                            <span className="truncate">{contact.email}</span>
                          </div>
                        )}
                      </div>

                      {/* Engagement Score */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <TrendingUp className="h-3 w-3 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">Engagement</span>
                        </div>
                        <Badge 
                          variant="outline" 
                          className={`text-xs ${getEngagementColor(contact.engagementScore || 0)}`}
                        >
                          {contact.engagementScore || 0}% • {getEngagementLabel(contact.engagementScore || 0)}
                        </Badge>
                      </div>

                      {/* Last Interaction */}
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        <span>{formatLastInteraction(contact.lastInteractionAt)}</span>
                      </div>

                      {/* AI Tags */}
                      {contact.aiTags && contact.aiTags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {contact.aiTags.slice(0, 2).map((tag) => (
                            <Badge key={tag} variant="secondary" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                          {contact.aiTags.length > 2 && (
                            <Badge variant="secondary" className="text-xs">
                              +{contact.aiTags.length - 2}
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    // List View
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                        <User className="h-5 w-5 text-primary" />
                      </div>
                      
                      <div className="flex-1 min-w-0 grid grid-cols-4 gap-4 items-center">
                        <div>
                          <h3 className="font-medium text-foreground truncate">
                            {contact.firstName} {contact.lastName}
                          </h3>
                          <p className="text-sm text-muted-foreground truncate">
                            {contact.email}
                          </p>
                        </div>
                        
                        <div>
                          <p className="text-sm text-foreground truncate">{contact.jobTitle}</p>
                          <p className="text-sm text-muted-foreground truncate">{contact.company}</p>
                        </div>
                        
                        <div className="text-center">
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${getEngagementColor(contact.engagementScore || 0)}`}
                          >
                            {contact.engagementScore || 0}%
                          </Badge>
                        </div>
                        
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground">
                            {formatLastInteraction(contact.lastInteractionAt)}
                          </p>
                        </div>
                      </div>
                      
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleContactAction(contact.id, 'Email')}>
                            <Mail className="h-4 w-4 mr-2" />
                            Email versturen
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleContactAction(contact.id, 'LinkedIn')}>
                            <Linkedin className="h-4 w-4 mr-2" />
                            LinkedIn bericht
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleContactAction(contact.id, 'Meeting')}>
                            <Calendar className="h-4 w-4 mr-2" />
                            Meeting plannen
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};