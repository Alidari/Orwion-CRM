import React from 'react';
import { CRMConversations } from '../components/crm/CRMConversations';

export default function CRMConversationsPage() {
    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-heading font-bold text-slate-800">Mesajlar</h1>
                    <p className="text-slate-500 mt-1">Misafirler ile WhatsApp sohbet yönetimi</p>
                </div>
            </div>

            <CRMConversations />
        </div>
    );
}
