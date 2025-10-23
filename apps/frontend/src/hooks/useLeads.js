import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dataService } from '../services/data';
import { useTenant } from '../contexts/TenantContext';
export const useLeads = (enabled = true) => {
    const { activeClientId } = useTenant();
    return useQuery({
        queryKey: ['leads', activeClientId],
        queryFn: () => dataService.getLeads(),
        enabled: enabled && !!activeClientId,
        staleTime: 2 * 60 * 1000, // 2 minutes
    });
};
export const useAvailableLeads = (filters, enabled = true) => {
    const { activeClientId } = useTenant();
    return useQuery({
        queryKey: ['available-leads', activeClientId, filters],
        queryFn: () => dataService.getAvailableLeads(filters),
        enabled: enabled && !!activeClientId,
        staleTime: 2 * 60 * 1000, // 2 minutes
    });
};
export const useCompanies = (enabled = true) => {
    const { activeClientId } = useTenant();
    return useQuery({
        queryKey: ['companies', activeClientId],
        queryFn: () => dataService.getCompanies(activeClientId || undefined),
        enabled: enabled && !!activeClientId,
        staleTime: 5 * 60 * 1000, // 5 minutes - companies change less frequently
    });
};
export const useContacts = (enabled = true) => {
    const { activeClientId } = useTenant();
    return useQuery({
        queryKey: ['contacts', activeClientId],
        queryFn: () => dataService.getContacts(activeClientId || undefined),
        enabled: enabled && !!activeClientId,
        staleTime: 2 * 60 * 1000, // 2 minutes
    });
};
export const useCreateContact = () => {
    const queryClient = useQueryClient();
    const { activeClientId } = useTenant();
    return useMutation({
        mutationFn: (contactData) => dataService.createContact({ ...contactData, client_id: activeClientId }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['contacts', activeClientId] });
            queryClient.invalidateQueries({ queryKey: ['available-leads', activeClientId] });
        },
    });
};
