import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Calendar, 
  Clock, 
  Video, 
  MapPin, 
  Users, 
  FileText,
  Zap,
  CheckCircle,
  X,
  MoreVertical,
  Edit,
  Copy,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Filter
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
  useToast,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@newbuildrs/ui';
import { salesService, type Meeting } from '../../../services/sales';

interface MeetingsSchedulerProps {
  clientId: string;
}

type ViewMode = 'calendar' | 'list';
type StatusFilter = 'all' | 'scheduled' | 'completed' | 'cancelled' | 'no_show';

export const MeetingsScheduler: React.FC<MeetingsSchedulerProps> = ({ clientId }) => {
  const { toast } = useToast();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('calendar');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  useEffect(() => {
    const loadMeetings = async () => {
      try {
        setIsLoading(true);
        const filters: any = {};
        
        if (statusFilter !== 'all') {
          filters.status = statusFilter;
        }

        // Get meetings for current month when in calendar view
        if (viewMode === 'calendar') {
          const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
          const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
          filters.startDate = startOfMonth.toISOString();
          filters.endDate = endOfMonth.toISOString();
        }

        const meetingsData = await salesService.getMeetings(clientId, filters);
        setMeetings(meetingsData);
      } catch (error) {
        console.error('Failed to load meetings:', error);
        toast({
          title: 'Fout bij laden meetings',
          description: 'Er is een fout opgetreden bij het laden van de meetings',
          variant: 'destructive'
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (clientId) {
      loadMeetings();
    }
  }, [clientId, statusFilter, viewMode, currentDate, toast]);

  const handleCreateMeeting = () => {
    toast({
      title: 'Meeting plannen',
      description: 'Meeting plannen functie komt binnenkort beschikbaar',
    });
  };

  const handleMeetingAction = (meetingId: string, action: string) => {
    console.log(`${action} action for meeting:`, meetingId);
    toast({
      title: `${action} gestart`,
      description: `${action} functie wordt uitgevoerd...`,
    });
  };

  const handleStatusChange = async (meetingId: string, newStatus: Meeting['status']) => {
    try {
      await salesService.updateMeeting(meetingId, { status: newStatus });
      
      setMeetings(prevMeetings => 
        prevMeetings.map(meeting => 
          meeting.id === meetingId ? { ...meeting, status: newStatus } : meeting
        )
      );
      
      toast({
        title: 'Meeting bijgewerkt',
        description: `Meeting status is gewijzigd naar ${getStatusLabel(newStatus)}`,
      });
    } catch (error) {
      console.error('Failed to update meeting:', error);
      toast({
        title: 'Fout bij bijwerken',
        description: 'Er is een fout opgetreden bij het bijwerken van de meeting',
        variant: 'destructive'
      });
    }
  };

  const getStatusColor = (status: Meeting['status']) => {
    switch (status) {
      case 'scheduled': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'completed': return 'bg-green-100 text-green-800 border-green-200';
      case 'cancelled': return 'bg-red-100 text-red-800 border-red-200';
      case 'no_show': return 'bg-orange-100 text-orange-800 border-orange-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusLabel = (status: Meeting['status']) => {
    switch (status) {
      case 'scheduled': return 'Gepland';
      case 'completed': return 'Voltooid';
      case 'cancelled': return 'Geannuleerd';
      case 'no_show': return 'Niet verschenen';
      default: return status;
    }
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('nl-NL', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('nl-NL', { 
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const isSameDay = (date1: Date, date2: Date) => {
    return date1.toDateString() === date2.toDateString();
  };

  // Get meetings for a specific date
  const getMeetingsForDate = (date: Date) => {
    return meetings.filter(meeting => 
      isSameDay(new Date(meeting.startTime), date)
    );
  };

  // Generate calendar days
  const generateCalendarDays = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());
    
    const days = [];
    const current = new Date(startDate);
    
    while (current <= lastDay || current.getDay() !== 0) {
      days.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    
    return days;
  };

  const calendarDays = generateCalendarDays();

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(newDate.getMonth() - 1);
      } else {
        newDate.setMonth(newDate.getMonth() + 1);
      }
      return newDate;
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
      {/* Header & Controls */}
      <div className="p-6 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="space-y-4">
          {/* Title and Create Button */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Meetings</h2>
              <p className="text-sm text-muted-foreground">
                {meetings.length} meetings • Planning & AI voorbereiding
              </p>
            </div>
            <Button onClick={handleCreateMeeting} className="gap-2">
              <Plus className="h-4 w-4" />
              Nieuwe Meeting
            </Button>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* View Mode Toggle */}
              <div className="flex items-center gap-1 p-1 bg-muted rounded-lg">
                <Button
                  variant={viewMode === 'calendar' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('calendar')}
                  className="text-xs"
                >
                  <Calendar className="h-3 w-3 mr-1" />
                  Kalender
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                  className="text-xs"
                >
                  Lijst
                </Button>
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <Select value={statusFilter} onValueChange={(value: StatusFilter) => setStatusFilter(value)}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle statussen</SelectItem>
                    <SelectItem value="scheduled">Gepland</SelectItem>
                    <SelectItem value="completed">Voltooid</SelectItem>
                    <SelectItem value="cancelled">Geannuleerd</SelectItem>
                    <SelectItem value="no_show">Niet verschenen</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Calendar Navigation */}
            {viewMode === 'calendar' && (
              <div className="flex items-center gap-3">
                <Button variant="outline" size="sm" onClick={() => navigateMonth('prev')}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <h3 className="text-lg font-medium min-w-48 text-center">
                  {currentDate.toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' })}
                </h3>
                <Button variant="outline" size="sm" onClick={() => navigateMonth('next')}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6">
        {viewMode === 'calendar' ? (
          // Calendar View
          <div className="space-y-4">
            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-1">
              {/* Day Headers */}
              {['Zo', 'Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za'].map((day) => (
                <div key={day} className="p-2 text-center text-sm font-medium text-muted-foreground">
                  {day}
                </div>
              ))}
              
              {/* Calendar Days */}
              {calendarDays.map((day, index) => {
                const dayMeetings = getMeetingsForDate(day);
                const isCurrentMonth = day.getMonth() === currentDate.getMonth();
                const isSelected = selectedDate && isSameDay(day, selectedDate);
                
                return (
                  <button
                    key={index}
                    onClick={() => setSelectedDate(isSelected ? null : day)}
                    className={`
                      p-2 min-h-24 border border-border rounded-md text-left transition-colors
                      ${isCurrentMonth ? 'bg-background hover:bg-muted/50' : 'bg-muted/20 text-muted-foreground'}
                      ${isToday(day) ? 'ring-2 ring-primary' : ''}
                      ${isSelected ? 'bg-primary/10 border-primary' : ''}
                    `}
                  >
                    <div className="space-y-1">
                      <span className={`text-sm font-medium ${isToday(day) ? 'text-primary' : ''}`}>
                        {day.getDate()}
                      </span>
                      <div className="space-y-1">
                        {dayMeetings.slice(0, 2).map((meeting) => (
                          <div
                            key={meeting.id}
                            className="text-xs p-1 bg-primary/10 text-primary rounded truncate"
                          >
                            {formatTime(meeting.startTime)} {meeting.title}
                          </div>
                        ))}
                        {dayMeetings.length > 2 && (
                          <div className="text-xs text-muted-foreground">
                            +{dayMeetings.length - 2} meer
                          </div>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Date Details */}
            {selectedDate && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">
                    {formatDate(selectedDate.toISOString())}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {getMeetingsForDate(selectedDate).length === 0 ? (
                    <p className="text-muted-foreground">Geen meetings gepland voor deze dag</p>
                  ) : (
                    <div className="space-y-3">
                      {getMeetingsForDate(selectedDate).map((meeting) => (
                        <MeetingCard
                          key={meeting.id}
                          meeting={meeting}
                          onStatusChange={handleStatusChange}
                          onAction={handleMeetingAction}
                          compact
                        />
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        ) : (
          // List View
          <div className="space-y-4">
            {meetings.length === 0 ? (
              <div className="h-full flex items-center justify-center">
                <div className="text-center space-y-4">
                  <div className="text-6xl opacity-50">📅</div>
                  <div>
                    <h3 className="text-lg font-medium text-foreground">Geen meetings gevonden</h3>
                    <p className="text-sm text-muted-foreground">
                      {statusFilter !== 'all'
                        ? 'Probeer de filters aan te passen'
                        : 'Plan je eerste meeting om te beginnen'
                      }
                    </p>
                  </div>
                  {statusFilter === 'all' && (
                    <Button onClick={handleCreateMeeting} className="gap-2">
                      <Plus className="h-4 w-4" />
                      Eerste Meeting Plannen
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {meetings.map((meeting) => (
                  <MeetingCard
                    key={meeting.id}
                    meeting={meeting}
                    onStatusChange={handleStatusChange}
                    onAction={handleMeetingAction}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// Meeting Card Component
interface MeetingCardProps {
  meeting: Meeting;
  onStatusChange: (meetingId: string, status: Meeting['status']) => void;
  onAction: (meetingId: string, action: string) => void;
  compact?: boolean;
}

const MeetingCard: React.FC<MeetingCardProps> = ({ 
  meeting, 
  onStatusChange, 
  onAction, 
  compact = false 
}) => {
  const formatTimeRange = (start: string, end: string) => {
    const startTime = new Date(start).toLocaleTimeString('nl-NL', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
    const endTime = new Date(end).toLocaleTimeString('nl-NL', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
    return `${startTime} - ${endTime}`;
  };

  const isUpcoming = new Date(meeting.startTime) > new Date();
  const isPast = new Date(meeting.endTime) < new Date();

  return (
    <Card className={`group hover:shadow-md transition-shadow ${compact ? '' : ''}`}>
      <CardContent className="p-4">
        <div className="space-y-3">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-medium text-foreground truncate">
                  {meeting.title}
                </h3>
                <Badge 
                  variant="outline" 
                  className={`text-xs ${getStatusColor(meeting.status)}`}
                >
                  {getStatusLabel(meeting.status)}
                </Badge>
              </div>
              
              {!compact && (
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    <span>{new Date(meeting.startTime).toLocaleDateString('nl-NL')}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    <span>{formatTimeRange(meeting.startTime, meeting.endTime)}</span>
                  </div>
                </div>
              )}
            </div>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onAction(meeting.id, 'Edit')}>
                  <Edit className="h-4 w-4 mr-2" />
                  Bewerken
                </DropdownMenuItem>
                {meeting.meetingUrl && (
                  <DropdownMenuItem onClick={() => onAction(meeting.id, 'Join')}>
                    <Video className="h-4 w-4 mr-2" />
                    Deelnemen
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => onAction(meeting.id, 'Copy')}>
                  <Copy className="h-4 w-4 mr-2" />
                  Link kopiëren
                </DropdownMenuItem>
                {meeting.status === 'scheduled' && (
                  <>
                    <DropdownMenuItem onClick={() => onStatusChange(meeting.id, 'completed')}>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Markeer voltooid
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onStatusChange(meeting.id, 'cancelled')}>
                      <X className="h-4 w-4 mr-2" />
                      Annuleren
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {compact && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-3 w-3" />
              <span>{formatTimeRange(meeting.startTime, meeting.endTime)}</span>
            </div>
          )}

          {/* Meeting Details */}
          {!compact && (
            <div className="space-y-2">
              {meeting.description && (
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {meeting.description}
                </p>
              )}
              
              <div className="flex items-center gap-4 text-sm">
                {meeting.meetingUrl && (
                  <div className="flex items-center gap-1 text-blue-600">
                    <Video className="h-3 w-3" />
                    <span>Online meeting</span>
                  </div>
                )}
                
                {meeting.location && (
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <MapPin className="h-3 w-3" />
                    <span className="truncate">{meeting.location}</span>
                  </div>
                )}
                
                {meeting.attendees && meeting.attendees.length > 0 && (
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Users className="h-3 w-3" />
                    <span>{meeting.attendees.length} deelnemers</span>
                  </div>
                )}
              </div>

              {/* AI Prep Summary */}
              {meeting.aiPrepSummary && (
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                  <div className="flex items-start gap-2">
                    <Zap className="h-4 w-4 text-yellow-600 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-yellow-800">AI Meeting Prep</p>
                      <p className="text-sm text-yellow-700 mt-1">{meeting.aiPrepSummary}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Agenda */}
              {meeting.agenda && (
                <div className="p-3 bg-muted/20 rounded-md">
                  <div className="flex items-start gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-foreground">Agenda</p>
                      <p className="text-sm text-muted-foreground mt-1">{meeting.agenda}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          {!compact && isUpcoming && meeting.status === 'scheduled' && (
            <div className="flex items-center gap-2 pt-2 border-t border-border">
              {meeting.meetingUrl && (
                <Button size="sm" className="gap-2" onClick={() => onAction(meeting.id, 'Join')}>
                  <Video className="h-3 w-3" />
                  Deelnemen
                </Button>
              )}
              <Button 
                variant="outline" 
                size="sm" 
                className="gap-2"
                onClick={() => onAction(meeting.id, 'Prep')}
              >
                <Zap className="h-3 w-3" />
                AI Prep
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

// Helper functions
function getStatusColor(status: Meeting['status']) {
  switch (status) {
    case 'scheduled': return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'completed': return 'bg-green-100 text-green-800 border-green-200';
    case 'cancelled': return 'bg-red-100 text-red-800 border-red-200';
    case 'no_show': return 'bg-orange-100 text-orange-800 border-orange-200';
    default: return 'bg-gray-100 text-gray-800 border-gray-200';
  }
}

function getStatusLabel(status: Meeting['status']) {
  switch (status) {
    case 'scheduled': return 'Gepland';
    case 'completed': return 'Voltooid';
    case 'cancelled': return 'Geannuleerd';
    case 'no_show': return 'Niet verschenen';
    default: return status;
  }
}