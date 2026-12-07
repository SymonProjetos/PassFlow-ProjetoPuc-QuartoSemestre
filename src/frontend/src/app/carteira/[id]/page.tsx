import type { Metadata } from 'next';
import { RequireAuth } from '@/components/RequireAuth';
import { TicketDetail } from './TicketDetail';

export const metadata: Metadata = {
    title: 'Ingresso digital',
};

export default async function TicketDetailPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;

    return (
        <RequireAuth>
            <TicketDetail ticketId={id} />
        </RequireAuth>
    );
}