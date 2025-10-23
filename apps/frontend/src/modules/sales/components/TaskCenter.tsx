import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Filter, 
  Calendar, 
  Clock, 
  AlertTriangle, 
  CheckCircle,
  Circle,
  PlayCircle,
  X,
  Mail,
  Phone,
  Users,
  Target,
  Zap,
  ChevronDown,
  MoreVertical,
  User,
  Building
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
import { salesService, type Task } from '../../../services/sales';

interface TaskCenterProps {
  clientId: string;
}

type TaskStatus = 'all' | 'pending' | 'in_progress' | 'completed' | 'cancelled';
type TaskType = 'all' | 'manual' | 'ai_suggested' | 'follow_up' | 'email' | 'call' | 'meeting';
type TaskPriority = 'all' | 'low' | 'medium' | 'high' | 'urgent';

export const TaskCenter: React.FC<TaskCenterProps> = ({ clientId }) => {
  const { toast } = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<TaskStatus>('all');
  const [typeFilter, setTypeFilter] = useState<TaskType>('all');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority>('all');
  const [dueDateFilter, setDueDateFilter] = useState<'all' | 'today' | 'tomorrow' | 'week' | 'overdue'>('all');

  useEffect(() => {
    const loadTasks = async () => {
      try {
        setIsLoading(true);
        const filters: any = {};
        
        if (statusFilter !== 'all') filters.status = statusFilter;
        if (typeFilter !== 'all') filters.type = typeFilter;
        
        if (dueDateFilter !== 'all') {
          const today = new Date();
          today.setHours(23, 59, 59, 999);
          
          switch (dueDateFilter) {
            case 'today':
              filters.dueDate = today.toISOString();
              break;
            case 'tomorrow':
              const tomorrow = new Date(today);
              tomorrow.setDate(tomorrow.getDate() + 1);
              filters.dueDate = tomorrow.toISOString();
              break;
            case 'week':
              const nextWeek = new Date(today);
              nextWeek.setDate(nextWeek.getDate() + 7);
              filters.dueDate = nextWeek.toISOString();
              break;
            case 'overdue':
              const yesterday = new Date();
              yesterday.setDate(yesterday.getDate() - 1);
              filters.dueDate = yesterday.toISOString();
              break;
          }
        }

        const tasksData = await salesService.getTasks(clientId, filters);
        
        // Filter by priority on frontend since backend doesn't support it yet
        let filteredTasks = tasksData;
        if (priorityFilter !== 'all') {
          filteredTasks = tasksData.filter(task => task.priority === priorityFilter);
        }

        setTasks(filteredTasks);
      } catch (error) {
        console.error('Failed to load tasks:', error);
        toast({
          title: 'Fout bij laden taken',
          description: 'Er is een fout opgetreden bij het laden van de taken',
          variant: 'destructive'
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (clientId) {
      loadTasks();
    }
  }, [clientId, statusFilter, typeFilter, priorityFilter, dueDateFilter, toast]);

  const handleTaskStatusChange = async (taskId: string, newStatus: Task['status']) => {
    try {
      await salesService.updateTask(taskId, { status: newStatus });
      
      // Update local state
      setTasks(prevTasks => 
        prevTasks.map(task => 
          task.id === taskId ? { ...task, status: newStatus } : task
        )
      );
      
      toast({
        title: 'Taak bijgewerkt',
        description: `Taak status is gewijzigd naar ${getStatusLabel(newStatus)}`,
      });
    } catch (error) {
      console.error('Failed to update task:', error);
      toast({
        title: 'Fout bij bijwerken',
        description: 'Er is een fout opgetreden bij het bijwerken van de taak',
        variant: 'destructive'
      });
    }
  };

  const handleCreateTask = () => {
    toast({
      title: 'Taak toevoegen',
      description: 'Taak toevoegen functie komt binnenkort beschikbaar',
    });
  };

  const getStatusIcon = (status: Task['status']) => {
    switch (status) {
      case 'pending': return Circle;
      case 'in_progress': return PlayCircle;
      case 'completed': return CheckCircle;
      case 'cancelled': return X;
      default: return Circle;
    }
  };

  const getStatusColor = (status: Task['status']) => {
    switch (status) {
      case 'pending': return 'text-gray-600';
      case 'in_progress': return 'text-blue-600';
      case 'completed': return 'text-green-600';
      case 'cancelled': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getStatusLabel = (status: Task['status']) => {
    switch (status) {
      case 'pending': return 'In wachtrij';
      case 'in_progress': return 'Bezig';
      case 'completed': return 'Voltooid';
      case 'cancelled': return 'Geannuleerd';
      default: return status;
    }
  };

  const getPriorityColor = (priority: Task['priority']) => {
    switch (priority) {
      case 'urgent': return 'bg-red-100 text-red-800 border-red-200';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getPriorityLabel = (priority: Task['priority']) => {
    switch (priority) {
      case 'urgent': return 'Urgent';
      case 'high': return 'Hoog';
      case 'medium': return 'Gemiddeld';
      case 'low': return 'Laag';
      default: return priority;
    }
  };

  const getTypeIcon = (type: Task['type']) => {
    switch (type) {
      case 'email': return Mail;
      case 'call': return Phone;
      case 'meeting': return Users;
      case 'follow_up': return Target;
      case 'ai_suggested': return Zap;
      default: return Circle;
    }
  };

  const getTypeColor = (type: Task['type']) => {
    switch (type) {
      case 'email': return 'text-blue-600';
      case 'call': return 'text-green-600';
      case 'meeting': return 'text-purple-600';
      case 'follow_up': return 'text-orange-600';
      case 'ai_suggested': return 'text-yellow-600';
      default: return 'text-gray-600';
    }
  };

  const formatDueDate = (dateString?: string) => {
    if (!dateString) return null;
    
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return { text: `${Math.abs(diffDays)} dagen te laat`, color: 'text-red-600' };
    if (diffDays === 0) return { text: 'Vandaag', color: 'text-orange-600' };
    if (diffDays === 1) return { text: 'Morgen', color: 'text-yellow-600' };
    if (diffDays < 7) return { text: `Over ${diffDays} dagen`, color: 'text-blue-600' };
    return { text: date.toLocaleDateString('nl-NL'), color: 'text-gray-600' };
  };

  const isOverdue = (dateString?: string) => {
    if (!dateString) return false;
    return new Date(dateString) < new Date();
  };

  // Group tasks by status for better organization
  const groupedTasks = {
    pending: tasks.filter(task => task.status === 'pending'),
    in_progress: tasks.filter(task => task.status === 'in_progress'),
    completed: tasks.filter(task => task.status === 'completed'),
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
              <h2 className="text-xl font-semibold text-foreground">Taken</h2>
              <p className="text-sm text-muted-foreground">
                {tasks.length} taken • AI suggesties & follow-ups
              </p>
            </div>
            <Button onClick={handleCreateTask} className="gap-2">
              <Plus className="h-4 w-4" />
              Nieuwe Taak
            </Button>
          </div>

          {/* Filters */}
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Filters:</span>
            </div>

            <Select value={statusFilter} onValueChange={(value: TaskStatus) => setStatusFilter(value)}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alle statussen</SelectItem>
                <SelectItem value="pending">In wachtrij</SelectItem>
                <SelectItem value="in_progress">Bezig</SelectItem>
                <SelectItem value="completed">Voltooid</SelectItem>
                <SelectItem value="cancelled">Geannuleerd</SelectItem>
              </SelectContent>
            </Select>

            <Select value={typeFilter} onValueChange={(value: TaskType) => setTypeFilter(value)}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alle types</SelectItem>
                <SelectItem value="manual">Handmatig</SelectItem>
                <SelectItem value="ai_suggested">AI Suggestie</SelectItem>
                <SelectItem value="follow_up">Follow-up</SelectItem>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="call">Telefoongesprek</SelectItem>
                <SelectItem value="meeting">Meeting</SelectItem>
              </SelectContent>
            </Select>

            <Select value={priorityFilter} onValueChange={(value: TaskPriority) => setPriorityFilter(value)}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alle prioriteiten</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
                <SelectItem value="high">Hoog</SelectItem>
                <SelectItem value="medium">Gemiddeld</SelectItem>
                <SelectItem value="low">Laag</SelectItem>
              </SelectContent>
            </Select>

            <Select value={dueDateFilter} onValueChange={(value: typeof dueDateFilter) => setDueDateFilter(value)}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alle deadlines</SelectItem>
                <SelectItem value="overdue">Te laat</SelectItem>
                <SelectItem value="today">Vandaag</SelectItem>
                <SelectItem value="tomorrow">Morgen</SelectItem>
                <SelectItem value="week">Deze week</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Task Content */}
      <div className="flex-1 overflow-auto p-6">
        {tasks.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center space-y-4">
              <div className="text-6xl opacity-50">✅</div>
              <div>
                <h3 className="text-lg font-medium text-foreground">Geen taken gevonden</h3>
                <p className="text-sm text-muted-foreground">
                  {statusFilter !== 'all' || typeFilter !== 'all' || priorityFilter !== 'all' || dueDateFilter !== 'all'
                    ? 'Probeer de filters aan te passen'
                    : 'Voeg je eerste taak toe om te beginnen'
                  }
                </p>
              </div>
              {statusFilter === 'all' && typeFilter === 'all' && priorityFilter === 'all' && dueDateFilter === 'all' && (
                <Button onClick={handleCreateTask} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Eerste Taak Toevoegen
                </Button>
              )}
            </div>
          </div>
        ) : statusFilter === 'all' ? (
          // Kanban-style view when showing all statuses
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Pending Tasks */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Circle className="h-5 w-5 text-gray-600" />
                <h3 className="font-medium text-foreground">In Wachtrij</h3>
                <Badge variant="secondary">{groupedTasks.pending.length}</Badge>
              </div>
              <div className="space-y-3">
                {groupedTasks.pending.map((task) => (
                  <TaskCard 
                    key={task.id} 
                    task={task} 
                    onStatusChange={handleTaskStatusChange}
                  />
                ))}
              </div>
            </div>

            {/* In Progress Tasks */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <PlayCircle className="h-5 w-5 text-blue-600" />
                <h3 className="font-medium text-foreground">Bezig</h3>
                <Badge variant="secondary">{groupedTasks.in_progress.length}</Badge>
              </div>
              <div className="space-y-3">
                {groupedTasks.in_progress.map((task) => (
                  <TaskCard 
                    key={task.id} 
                    task={task} 
                    onStatusChange={handleTaskStatusChange}
                  />
                ))}
              </div>
            </div>

            {/* Completed Tasks */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <h3 className="font-medium text-foreground">Voltooid</h3>
                <Badge variant="secondary">{groupedTasks.completed.length}</Badge>
              </div>
              <div className="space-y-3">
                {groupedTasks.completed.map((task) => (
                  <TaskCard 
                    key={task.id} 
                    task={task} 
                    onStatusChange={handleTaskStatusChange}
                  />
                ))}
              </div>
            </div>
          </div>
        ) : (
          // List view when filtering by specific status
          <div className="space-y-3">
            {tasks.map((task) => (
              <TaskCard 
                key={task.id} 
                task={task} 
                onStatusChange={handleTaskStatusChange}
                showStatus={true}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Task Card Component
interface TaskCardProps {
  task: Task;
  onStatusChange: (taskId: string, status: Task['status']) => void;
  showStatus?: boolean;
}

const TaskCard: React.FC<TaskCardProps> = ({ task, onStatusChange, showStatus = false }) => {
  const StatusIcon = getStatusIcon(task.status);
  const TypeIcon = getTypeIcon(task.type);
  const dueDate = formatDueDate(task.dueDate);
  const overdue = isOverdue(task.dueDate);

  return (
    <Card className={`group hover:shadow-md transition-shadow ${overdue ? 'border-red-200 bg-red-50/50' : ''}`}>
      <CardContent className="p-4">
        <div className="space-y-3">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <button
                onClick={() => {
                  const nextStatus = task.status === 'pending' ? 'in_progress' : 
                                   task.status === 'in_progress' ? 'completed' : 'pending';
                  onStatusChange(task.id, nextStatus);
                }}
                className={`p-1 rounded-full hover:bg-muted transition-colors ${getStatusColor(task.status)}`}
              >
                <StatusIcon className="h-4 w-4" />
              </button>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className={`font-medium text-foreground truncate ${task.status === 'completed' ? 'line-through opacity-60' : ''}`}>
                    {task.title}
                  </h3>
                  {showStatus && (
                    <Badge variant="outline" className="text-xs">
                      {getStatusLabel(task.status)}
                    </Badge>
                  )}
                </div>
                {task.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {task.description}
                  </p>
                )}
              </div>
            </div>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onStatusChange(task.id, 'in_progress')}>
                  <PlayCircle className="h-4 w-4 mr-2" />
                  Start taak
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onStatusChange(task.id, 'completed')}>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Markeer voltooid
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onStatusChange(task.id, 'cancelled')}>
                  <X className="h-4 w-4 mr-2" />
                  Annuleren
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Metadata */}
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1">
                <TypeIcon className={`h-3 w-3 ${getTypeColor(task.type)}`} />
                <span className="text-muted-foreground capitalize">{task.type.replace('_', ' ')}</span>
              </div>
              
              <Badge 
                variant="outline" 
                className={`text-xs ${getPriorityColor(task.priority)}`}
              >
                {getPriorityLabel(task.priority)}
              </Badge>
            </div>

            {dueDate && (
              <div className={`flex items-center gap-1 text-xs ${dueDate.color}`}>
                <Clock className="h-3 w-3" />
                <span>{dueDate.text}</span>
                {overdue && <AlertTriangle className="h-3 w-3" />}
              </div>
            )}
          </div>

          {/* AI Context or Assignment */}
          {(task.aiContext || task.assignedTo) && (
            <div className="text-xs text-muted-foreground">
              {task.aiContext && (
                <div className="flex items-center gap-1">
                  <Zap className="h-3 w-3" />
                  <span>AI gegenereerd</span>
                </div>
              )}
              {task.assignedTo && (
                <div className="flex items-center gap-1">
                  <User className="h-3 w-3" />
                  <span>Toegewezen aan {task.assignedTo}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

// Helper functions moved outside component to avoid recreation
function getStatusIcon(status: Task['status']) {
  switch (status) {
    case 'pending': return Circle;
    case 'in_progress': return PlayCircle;
    case 'completed': return CheckCircle;
    case 'cancelled': return X;
    default: return Circle;
  }
}

function getStatusColor(status: Task['status']) {
  switch (status) {
    case 'pending': return 'text-gray-600';
    case 'in_progress': return 'text-blue-600';
    case 'completed': return 'text-green-600';
    case 'cancelled': return 'text-red-600';
    default: return 'text-gray-600';
  }
}

function getTypeIcon(type: Task['type']) {
  switch (type) {
    case 'email': return Mail;
    case 'call': return Phone;
    case 'meeting': return Users;
    case 'follow_up': return Target;
    case 'ai_suggested': return Zap;
    default: return Circle;
  }
}

function getTypeColor(type: Task['type']) {
  switch (type) {
    case 'email': return 'text-blue-600';
    case 'call': return 'text-green-600';
    case 'meeting': return 'text-purple-600';
    case 'follow_up': return 'text-orange-600';
    case 'ai_suggested': return 'text-yellow-600';
    default: return 'text-gray-600';
  }
}

function formatDueDate(dateString?: string) {
  if (!dateString) return null;
  
  const date = new Date(dateString);
  const now = new Date();
  const diffDays = Math.floor((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  
  if (diffDays < 0) return { text: `${Math.abs(diffDays)} dagen te laat`, color: 'text-red-600' };
  if (diffDays === 0) return { text: 'Vandaag', color: 'text-orange-600' };
  if (diffDays === 1) return { text: 'Morgen', color: 'text-yellow-600' };
  if (diffDays < 7) return { text: `Over ${diffDays} dagen`, color: 'text-blue-600' };
  return { text: date.toLocaleDateString('nl-NL'), color: 'text-gray-600' };
}

function isOverdue(dateString?: string) {
  if (!dateString) return false;
  return new Date(dateString) < new Date();
}