import { supabase } from './supabase';

// Re-export existing deals interfaces
export type { Deal, Pipeline, PipelineStage } from './deals';

// New Sales Workspace interfaces
export interface Task {
  id: string;
  clientId: string;
  contactId?: string;
  dealId?: string;
  title: string;
  description?: string;
  type: 'manual' | 'ai_suggested' | 'follow_up' | 'email' | 'call' | 'meeting';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  dueDate?: string;
  assignedTo?: string;
  aiContext?: any;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Meeting {
  id: string;
  clientId: string;
  contactId?: string;
  dealId?: string;
  title: string;
  description?: string;
  meetingUrl?: string;
  location?: string;
  startTime: string;
  endTime: string;
  attendees: string[];
  agenda?: string;
  prepNotes?: string;
  aiPrepSummary?: string;
  outcome?: string;
  followUpNotes?: string;
  status: 'scheduled' | 'completed' | 'cancelled' | 'no_show';
  createdAt: string;
  updatedAt: string;
}

export interface SalesCommunication {
  id: string;
  clientId: string;
  contactId?: string;
  dealId?: string;
  type: 'email' | 'linkedin' | 'call' | 'sms' | 'whatsapp';
  direction: 'inbound' | 'outbound';
  subject?: string;
  content?: string;
  channelId?: string;
  sentiment?: 'positive' | 'neutral' | 'negative';
  engagementScore: number;
  responseTimeHours?: number;
  metadata?: any;
  aiSummary?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Campaign {
  id: string;
  clientId: string;
  name: string;
  description?: string;
  type: 'email' | 'linkedin' | 'mixed';
  status: 'draft' | 'active' | 'paused' | 'completed';
  targetAudience?: any;
  templates?: any;
  metrics?: any;
  startDate?: string;
  endDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Contact {
  id: string;
  clientId: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  company?: string;
  jobTitle?: string;
  linkedin?: string;
  engagementScore?: number;
  aiSummary?: string;
  lastInteractionAt?: string;
  aiTags?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SalesMetrics {
  totalDeals: number;
  totalValue: number;
  averageDealValue: number;
  conversionRate: number;
  averageSalesCycle: number;
  activeTasks: number;
  upcomingMeetings: number;
  responseRate: number;
  pipelineVelocity: number;
}

export const salesService = {
  // === TASKS ===
  async getTasks(clientId: string, filters?: {
    status?: string;
    type?: string;
    assignedTo?: string;
    dueDate?: string;
  }): Promise<Task[]> {
    let query = supabase
      .from('tasks')
      .select('*')
      .eq('client_id', clientId)
      .order('created_at', { ascending: false });

    if (filters?.status) {
      query = query.eq('status', filters.status);
    }
    if (filters?.type) {
      query = query.eq('type', filters.type);
    }
    if (filters?.assignedTo) {
      query = query.eq('assigned_to', filters.assignedTo);
    }
    if (filters?.dueDate) {
      query = query.lte('due_date', filters.dueDate);
    }

    const { data, error } = await query;
    if (error) throw error;

    return (data || []).map(task => ({
      id: task.id,
      clientId: task.client_id,
      contactId: task.contact_id,
      dealId: task.deal_id,
      title: task.title,
      description: task.description,
      type: task.type,
      priority: task.priority,
      status: task.status,
      dueDate: task.due_date,
      assignedTo: task.assigned_to,
      aiContext: task.ai_context,
      completedAt: task.completed_at,
      createdAt: task.created_at,
      updatedAt: task.updated_at
    }));
  },

  async createTask(task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>): Promise<Task> {
    const { data, error } = await supabase
      .from('tasks')
      .insert([{
        client_id: task.clientId,
        contact_id: task.contactId,
        deal_id: task.dealId,
        title: task.title,
        description: task.description,
        type: task.type,
        priority: task.priority,
        status: task.status,
        due_date: task.dueDate,
        assigned_to: task.assignedTo,
        ai_context: task.aiContext
      }])
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      clientId: data.client_id,
      contactId: data.contact_id,
      dealId: data.deal_id,
      title: data.title,
      description: data.description,
      type: data.type,
      priority: data.priority,
      status: data.status,
      dueDate: data.due_date,
      assignedTo: data.assigned_to,
      aiContext: data.ai_context,
      completedAt: data.completed_at,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  },

  async updateTask(taskId: string, updates: Partial<Task>): Promise<Task> {
    const updateData: any = {};
    
    if (updates.title !== undefined) updateData.title = updates.title;
    if (updates.description !== undefined) updateData.description = updates.description;
    if (updates.status !== undefined) updateData.status = updates.status;
    if (updates.priority !== undefined) updateData.priority = updates.priority;
    if (updates.dueDate !== undefined) updateData.due_date = updates.dueDate;
    if (updates.assignedTo !== undefined) updateData.assigned_to = updates.assignedTo;
    if (updates.status === 'completed' && !updates.completedAt) {
      updateData.completed_at = new Date().toISOString();
    }
    
    updateData.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('tasks')
      .update(updateData)
      .eq('id', taskId)
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      clientId: data.client_id,
      contactId: data.contact_id,
      dealId: data.deal_id,
      title: data.title,
      description: data.description,
      type: data.type,
      priority: data.priority,
      status: data.status,
      dueDate: data.due_date,
      assignedTo: data.assigned_to,
      aiContext: data.ai_context,
      completedAt: data.completed_at,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  },

  async deleteTask(taskId: string): Promise<void> {
    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', taskId);

    if (error) throw error;
  },

  // === MEETINGS ===
  async getMeetings(clientId: string, filters?: {
    status?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<Meeting[]> {
    let query = supabase
      .from('meetings')
      .select('*')
      .eq('client_id', clientId)
      .order('start_time', { ascending: true });

    if (filters?.status) {
      query = query.eq('status', filters.status);
    }
    if (filters?.startDate) {
      query = query.gte('start_time', filters.startDate);
    }
    if (filters?.endDate) {
      query = query.lte('start_time', filters.endDate);
    }

    const { data, error } = await query;
    if (error) throw error;

    return (data || []).map(meeting => ({
      id: meeting.id,
      clientId: meeting.client_id,
      contactId: meeting.contact_id,
      dealId: meeting.deal_id,
      title: meeting.title,
      description: meeting.description,
      meetingUrl: meeting.meeting_url,
      location: meeting.location,
      startTime: meeting.start_time,
      endTime: meeting.end_time,
      attendees: meeting.attendees || [],
      agenda: meeting.agenda,
      prepNotes: meeting.prep_notes,
      aiPrepSummary: meeting.ai_prep_summary,
      outcome: meeting.outcome,
      followUpNotes: meeting.follow_up_notes,
      status: meeting.status,
      createdAt: meeting.created_at,
      updatedAt: meeting.updated_at
    }));
  },

  async createMeeting(meeting: Omit<Meeting, 'id' | 'createdAt' | 'updatedAt'>): Promise<Meeting> {
    const { data, error } = await supabase
      .from('meetings')
      .insert([{
        client_id: meeting.clientId,
        contact_id: meeting.contactId,
        deal_id: meeting.dealId,
        title: meeting.title,
        description: meeting.description,
        meeting_url: meeting.meetingUrl,
        location: meeting.location,
        start_time: meeting.startTime,
        end_time: meeting.endTime,
        attendees: meeting.attendees,
        agenda: meeting.agenda,
        prep_notes: meeting.prepNotes,
        ai_prep_summary: meeting.aiPrepSummary,
        outcome: meeting.outcome,
        follow_up_notes: meeting.followUpNotes,
        status: meeting.status
      }])
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      clientId: data.client_id,
      contactId: data.contact_id,
      dealId: data.deal_id,
      title: data.title,
      description: data.description,
      meetingUrl: data.meeting_url,
      location: data.location,
      startTime: data.start_time,
      endTime: data.end_time,
      attendees: data.attendees || [],
      agenda: data.agenda,
      prepNotes: data.prep_notes,
      aiPrepSummary: data.ai_prep_summary,
      outcome: data.outcome,
      followUpNotes: data.follow_up_notes,
      status: data.status,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  },

  async updateMeeting(meetingId: string, updates: Partial<Meeting>): Promise<Meeting> {
    const updateData: any = {};
    
    if (updates.title !== undefined) updateData.title = updates.title;
    if (updates.description !== undefined) updateData.description = updates.description;
    if (updates.meetingUrl !== undefined) updateData.meeting_url = updates.meetingUrl;
    if (updates.location !== undefined) updateData.location = updates.location;
    if (updates.startTime !== undefined) updateData.start_time = updates.startTime;
    if (updates.endTime !== undefined) updateData.end_time = updates.endTime;
    if (updates.attendees !== undefined) updateData.attendees = updates.attendees;
    if (updates.agenda !== undefined) updateData.agenda = updates.agenda;
    if (updates.prepNotes !== undefined) updateData.prep_notes = updates.prepNotes;
    if (updates.aiPrepSummary !== undefined) updateData.ai_prep_summary = updates.aiPrepSummary;
    if (updates.outcome !== undefined) updateData.outcome = updates.outcome;
    if (updates.followUpNotes !== undefined) updateData.follow_up_notes = updates.followUpNotes;
    if (updates.status !== undefined) updateData.status = updates.status;
    
    updateData.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('meetings')
      .update(updateData)
      .eq('id', meetingId)
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      clientId: data.client_id,
      contactId: data.contact_id,
      dealId: data.deal_id,
      title: data.title,
      description: data.description,
      meetingUrl: data.meeting_url,
      location: data.location,
      startTime: data.start_time,
      endTime: data.end_time,
      attendees: data.attendees || [],
      agenda: data.agenda,
      prepNotes: data.prep_notes,
      aiPrepSummary: data.ai_prep_summary,
      outcome: data.outcome,
      followUpNotes: data.follow_up_notes,
      status: data.status,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  },

  async deleteMeeting(meetingId: string): Promise<void> {
    const { error } = await supabase
      .from('meetings')
      .delete()
      .eq('id', meetingId);

    if (error) throw error;
  },

  // === COMMUNICATIONS ===
  async getCommunications(clientId: string, filters?: {
    type?: string;
    contactId?: string;
    dealId?: string;
    direction?: string;
  }): Promise<SalesCommunication[]> {
    let query = supabase
      .from('sales_communications')
      .select('*')
      .eq('client_id', clientId)
      .order('created_at', { ascending: false });

    if (filters?.type) query = query.eq('type', filters.type);
    if (filters?.contactId) query = query.eq('contact_id', filters.contactId);
    if (filters?.dealId) query = query.eq('deal_id', filters.dealId);
    if (filters?.direction) query = query.eq('direction', filters.direction);

    const { data, error } = await query;
    if (error) throw error;

    return (data || []).map(comm => ({
      id: comm.id,
      clientId: comm.client_id,
      contactId: comm.contact_id,
      dealId: comm.deal_id,
      type: comm.type,
      direction: comm.direction,
      subject: comm.subject,
      content: comm.content,
      channelId: comm.channel_id,
      sentiment: comm.sentiment,
      engagementScore: comm.engagement_score || 0,
      responseTimeHours: comm.response_time_hours,
      metadata: comm.metadata,
      aiSummary: comm.ai_summary,
      createdAt: comm.created_at,
      updatedAt: comm.updated_at
    }));
  },

  // === CONTACTS (Enhanced) ===
  async getContacts(clientId: string, filters?: {
    search?: string;
    engagementScore?: number;
    tags?: string[];
  }): Promise<Contact[]> {
    let query = supabase
      .from('contacts')
      .select('*')
      .eq('client_id', clientId)
      .order('last_interaction_at', { ascending: false, nullsLast: true });

    // Simple text search across name and email fields
    if (filters?.search) {
      query = query.or(`first_name.ilike.%${filters.search}%,last_name.ilike.%${filters.search}%,email.ilike.%${filters.search}%`);
    }

    if (filters?.engagementScore) {
      query = query.gte('engagement_score', filters.engagementScore);
    }

    const { data, error } = await query;
    if (error) throw error;

    return (data || []).map(contact => ({
      id: contact.id,
      clientId: contact.client_id,
      firstName: contact.first_name,
      lastName: contact.last_name,
      email: contact.email,
      phone: contact.phone,
      company: contact.company,
      jobTitle: contact.job_title,
      linkedin: contact.linkedin,
      engagementScore: contact.engagement_score || 0,
      aiSummary: contact.ai_summary,
      lastInteractionAt: contact.last_interaction_at,
      aiTags: contact.ai_tags || [],
      createdAt: contact.created_at,
      updatedAt: contact.updated_at
    }));
  },

  // === SALES METRICS ===
  async getSalesMetrics(clientId: string, dateRange?: {
    startDate: string;
    endDate: string;
  }): Promise<SalesMetrics> {
    // Get deals for pipeline metrics
    const { data: deals, error: dealsError } = await supabase
      .from('deals')
      .select('value, status, created_at, stage_entered_at')
      .eq('client_id', clientId);

    if (dealsError) throw dealsError;

    // Get active tasks count
    const { count: activeTasks, error: tasksError } = await supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })
      .eq('client_id', clientId)
      .in('status', ['pending', 'in_progress']);

    if (tasksError) throw tasksError;

    // Get upcoming meetings count
    const { count: upcomingMeetings, error: meetingsError } = await supabase
      .from('meetings')
      .select('*', { count: 'exact', head: true })
      .eq('client_id', clientId)
      .eq('status', 'scheduled')
      .gte('start_time', new Date().toISOString());

    if (meetingsError) throw meetingsError;

    // Calculate metrics
    const totalDeals = deals?.length || 0;
    const totalValue = deals?.reduce((sum, deal) => {
      const value = deal.value ? parseFloat(deal.value) : 0;
      return sum + (isNaN(value) ? 0 : value);
    }, 0) || 0;
    const averageDealValue = totalDeals > 0 ? totalValue / totalDeals : 0;

    // Mock calculated metrics (would be enhanced with real data)
    const conversionRate = 0.25; // 25% - would be calculated from stage conversions
    const averageSalesCycle = 30; // 30 days - would be calculated from deal lifecycle
    const responseRate = 0.65; // 65% - would be calculated from communications
    const pipelineVelocity = 1.2; // 1.2x - would be calculated from deal progression

    return {
      totalDeals,
      totalValue,
      averageDealValue,
      conversionRate,
      averageSalesCycle,
      activeTasks: activeTasks || 0,
      upcomingMeetings: upcomingMeetings || 0,
      responseRate,
      pipelineVelocity
    };
  },

  // === AI INSIGHTS ===
  async getAIInsights(clientId: string): Promise<{
    dailyActions: Array<{
      type: 'follow_up' | 'meeting' | 'email' | 'call';
      title: string;
      description: string;
      priority: 'high' | 'medium' | 'low';
      contactId?: string;
      dealId?: string;
    }>;
    recommendations: Array<{
      type: 'deal_risk' | 'opportunity' | 'optimization';
      title: string;
      description: string;
      impact: 'high' | 'medium' | 'low';
    }>;
  }> {
    // This would be enhanced with real AI analysis
    // For now, return mock data based on actual database queries

    // Get overdue tasks for daily actions
    const { data: overdueTasks } = await supabase
      .from('tasks')
      .select('*')
      .eq('client_id', clientId)
      .lt('due_date', new Date().toISOString())
      .eq('status', 'pending')
      .limit(5);

    // Get upcoming meetings
    const { data: upcomingMeetings } = await supabase
      .from('meetings')
      .select('*')
      .eq('client_id', clientId)
      .eq('status', 'scheduled')
      .gte('start_time', new Date().toISOString())
      .lt('start_time', new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString())
      .limit(3);

    const dailyActions = [
      ...(overdueTasks || []).map(task => ({
        type: 'follow_up' as const,
        title: `Follow up: ${task.title}`,
        description: `Overdue task requires immediate attention`,
        priority: 'high' as const,
        contactId: task.contact_id,
        dealId: task.deal_id
      })),
      ...(upcomingMeetings || []).map(meeting => ({
        type: 'meeting' as const,
        title: `Prepare for: ${meeting.title}`,
        description: `Meeting scheduled for today`,
        priority: 'medium' as const,
        contactId: meeting.contact_id,
        dealId: meeting.deal_id
      }))
    ];

    const recommendations = [
      {
        type: 'deal_risk' as const,
        title: 'Stale deals in pipeline',
        description: 'Several deals haven\'t moved stages in 14+ days',
        impact: 'high' as const
      },
      {
        type: 'opportunity' as const,
        title: 'High-engagement contacts',
        description: 'Identify warm leads ready for outreach',
        impact: 'medium' as const
      },
      {
        type: 'optimization' as const,
        title: 'Follow-up automation',
        description: 'Automate routine follow-up sequences',
        impact: 'medium' as const
      }
    ];

    return {
      dailyActions,
      recommendations
    };
  }
};