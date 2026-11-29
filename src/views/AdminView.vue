<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useAdminStore } from '../stores/admin'
import { useAuthStore } from '../stores/auth'
import { useFunStore } from '../stores/fun'
import { UserRole } from '../types'
import { 
  ShieldCheck, 
  Users, 
  Key, 
  Flag, 
  Activity, 
  Plus, 
  Ban, 
  RotateCcw, 
  Trash2, 
  CheckCircle, 
  Megaphone, 
  AlertTriangle,
  Lock,
  Search,
  Sparkles
} from 'lucide-vue-next'
import confetti from 'canvas-confetti'

const adminStore = useAdminStore()
const auth = useAuthStore()
const funStore = useFunStore()

const activeTab = ref<'overview' | 'members' | 'invitations' | 'reports' | 'announcements' | 'audit'>('overview')

// Invite Code Generator form
const inviteMaxUses = ref(5)
const inviteNotes = ref('')
const adminError = ref('')

// Announcement form
const annTitle = ref('')
const annContent = ref('')
const annPriority = ref<'normal' | 'high' | 'urgent'>('normal')

const memberSearch = ref('')

const filteredMembers = computed(() => {
  if (!memberSearch.value.trim()) return adminStore.members
  const q = memberSearch.value.toLowerCase()
  return adminStore.members.filter(m => 
    m.full_name.toLowerCase().includes(q) || 
    m.username.toLowerCase().includes(q)
  )
})

async function handleGenerateInvite() {
  adminError.value = ''
  try {
    const newInv = await adminStore.generateInvitation({
    maxUses: Number(inviteMaxUses.value),
    notes: inviteNotes.value.trim() || undefined
    })
    inviteNotes.value = ''
    confetti({ particleCount: 30, spread: 60 })
    alert(`Invitation code ${newInv.code} generated successfully.`)
  } catch (error: unknown) {
    adminError.value = error instanceof Error ? error.message : 'Unable to create invitation.'
  }
}

async function handleAddAnnouncement() {
  if (!annTitle.value.trim() || !annContent.value.trim()) return

  adminError.value = ''
  try {
    const announcement = await adminStore.createAnnouncement({
      title: annTitle.value,
      content: annContent.value,
      priority: annPriority.value
    })
    funStore.announcements.unshift(announcement)
    annTitle.value = ''
    annContent.value = ''
    alert('Announcement broadcasted to all Homies members.')
  } catch (error: unknown) {
    adminError.value = error instanceof Error ? error.message : 'Unable to publish announcement.'
  }
}

async function runAdminAction(action: () => Promise<unknown>) {
  adminError.value = ''
  try {
    await action()
  } catch (error: unknown) {
    adminError.value = error instanceof Error ? error.message : 'The admin action failed.'
  }
}

function handleRoleChange(memberId: string, event: Event) {
  const select = event.target
  if (!(select instanceof HTMLSelectElement)) return
  void runAdminAction(() => adminStore.updateMemberRole(memberId, select.value as UserRole))
}

onMounted(() => {
  void runAdminAction(() => adminStore.loadDashboard())
})
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <div v-if="adminError" role="alert" class="mb-5 p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-sm text-rose-200">
      {{ adminError }}
    </div>
    
    <!-- Top Super Admin Banner -->
    <div class="glass-panel-glow rounded-3xl p-6 sm:p-8 border border-chocolate-700/80 mb-8 relative overflow-hidden">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2 mb-1">
            <span class="text-xs uppercase font-extrabold tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1">
              <ShieldCheck class="w-3.5 h-3.5 text-amber-400" />
              {{ auth.isSuperAdmin ? 'Founder & Super Admin Command Center' : 'Staff Administration' }}
            </span>
          </div>
          <h1 class="font-display font-black text-2xl sm:text-3xl text-cream-50 mt-1">
            Homies Connect Administration
          </h1>
          <p class="text-xs sm:text-sm text-cream-300/80 mt-1">
            Executive control panel for <strong>Vipul</strong>. Govern membership, invitations, audit logs, and circle safety.
          </p>
        </div>

        <div class="flex items-center gap-2.5 bg-chocolate-900/80 p-3 rounded-2xl border border-chocolate-800">
          <img :src="auth.profile?.avatar_url" class="w-10 h-10 rounded-full object-cover ring-2 ring-amber-400" />
          <div>
            <p class="text-xs font-bold text-cream-50 leading-tight">{{ auth.profile?.full_name }}</p>
            <p class="text-[10px] text-amber-300 font-semibold uppercase">{{ auth.userRole.replace('_', ' ') }} Access</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Navigation Tabs -->
    <div class="flex items-center gap-2 mb-8 overflow-x-auto pb-2 border-b border-chocolate-800">
      <button 
        v-for="tab in [
          { id: 'overview', label: 'Dashboard Overview', icon: Activity },
          { id: 'members', label: 'Member Roster', icon: Users },
          { id: 'invitations', label: 'Invitation Keys', icon: Key },
          { id: 'reports', label: 'Moderation Reports', icon: Flag },
          { id: 'announcements', label: 'Announcements', icon: Megaphone },
          { id: 'audit', label: 'Audit Trail', icon: Lock },
        ]"
        :key="tab.id"
        @click="activeTab = (tab.id as any)"
        class="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all"
        :class="activeTab === tab.id ? 'bg-mint-500 text-chocolate-950 shadow-glow-mint' : 'glass-panel text-cream-300 hover:text-white'"
      >
        <component :is="tab.icon" class="w-4 h-4" />
        <span>{{ tab.label }}</span>
      </button>
    </div>

    <!-- TAB 1: OVERVIEW -->
    <div v-if="activeTab === 'overview'" class="space-y-8 animate-fade-scale">
      
      <!-- Metric Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div class="glass-panel rounded-3xl p-5 border border-chocolate-800">
          <p class="text-xs text-cream-400 font-medium">Total Circle Members</p>
          <h3 class="font-display font-extrabold text-2xl sm:text-3xl text-cream-50 mt-1">
            {{ adminStore.stats.totalMembers }}
          </h3>
          <span class="text-[10px] text-mint-400 mt-2 block font-medium">Private invited friends</span>
        </div>

        <div class="glass-panel rounded-3xl p-5 border border-chocolate-800">
          <p class="text-xs text-cream-400 font-medium">Active Online Now</p>
          <h3 class="font-display font-extrabold text-2xl sm:text-3xl text-mint-400 mt-1">
            {{ adminStore.stats.activeMembers }}
          </h3>
          <span class="text-[10px] text-cream-400/80 mt-2 block font-medium">Real-time connected</span>
        </div>

        <div class="glass-panel rounded-3xl p-5 border border-chocolate-800">
          <p class="text-xs text-cream-400 font-medium">Active Invitation Keys</p>
          <h3 class="font-display font-extrabold text-2xl sm:text-3xl text-amber-300 mt-1">
            {{ adminStore.stats.pendingInvites }}
          </h3>
          <span class="text-[10px] text-cream-400/80 mt-2 block font-medium">Controlled access</span>
        </div>

        <div class="glass-panel rounded-3xl p-5 border border-chocolate-800">
          <p class="text-xs text-cream-400 font-medium">Pending Moderation</p>
          <h3 class="font-display font-extrabold text-2xl sm:text-3xl text-rose-400 mt-1">
            {{ adminStore.stats.activeReports }}
          </h3>
          <span class="text-[10px] text-cream-400/80 mt-2 block font-medium">Reports requiring review</span>
        </div>
      </div>

      <!-- Quick Actions Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        <!-- Generate Invite Shortcut -->
        <div class="glass-panel rounded-3xl p-6 border border-chocolate-800 space-y-4">
          <h3 class="font-display font-bold text-base text-cream-50 flex items-center gap-2">
            <Key class="w-5 h-5 text-mint-400" />
            Quick Generate Invite Code
          </h3>
          <div class="space-y-3">
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="text-xs text-cream-300 font-medium block mb-1">Max Usages</label>
                <input v-model.number="inviteMaxUses" type="number" min="1" max="100" class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl px-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400" />
              </div>
              <div>
                <label class="text-xs text-cream-300 font-medium block mb-1">Notes / Target Group</label>
                <input v-model="inviteNotes" type="text" placeholder="For College Besties" class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl px-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400" />
              </div>
            </div>
            <p class="text-[11px] text-cream-400">Keys are generated with cryptographic randomness and should be shared privately.</p>
            <button :disabled="adminStore.isLoading" @click="handleGenerateInvite" class="w-full py-2.5 rounded-xl bg-mint-500 hover:bg-mint-400 text-chocolate-950 font-bold text-xs shadow-glow-mint transition-all disabled:opacity-50">
              Generate & Activate Key
            </button>
          </div>
        </div>

        <!-- System Security Health -->
        <div class="glass-panel rounded-3xl p-6 border border-chocolate-800 space-y-4">
          <h3 class="font-display font-bold text-base text-cream-50 flex items-center gap-2">
            <ShieldCheck class="w-5 h-5 text-amber-400" />
            Security & Compliance Status
          </h3>
          <div class="space-y-2.5 text-xs text-cream-200">
            <div class="p-3 rounded-2xl bg-chocolate-900/60 border border-chocolate-800 flex items-center justify-between">
              <span>Row Level Security (RLS)</span>
              <span class="text-mint-400 font-bold">ACTIVE (24/24 Tables)</span>
            </div>
            <div class="p-3 rounded-2xl bg-chocolate-900/60 border border-chocolate-800 flex items-center justify-between">
              <span>Registration Mode</span>
              <span class="text-mint-400 font-bold">STRICT INVITE-ONLY</span>
            </div>
            <div class="p-3 rounded-2xl bg-chocolate-900/60 border border-chocolate-800 flex items-center justify-between">
              <span>Founder Privilege Root</span>
              <span class="text-amber-400 font-bold">VIPUL (Immutable)</span>
            </div>
          </div>
        </div>

      </div>

    </div>

    <!-- TAB 2: MEMBERS MANAGEMENT -->
    <div v-if="activeTab === 'members'" class="space-y-6 animate-fade-scale">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h3 class="font-display font-bold text-base text-cream-50">Circle Members Directory</h3>
        <div class="relative w-full sm:w-64">
          <Search class="w-4 h-4 text-cream-400 absolute left-3 top-2.5" />
          <input 
            v-model="memberSearch" 
            type="text" 
            placeholder="Search member..." 
            class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400"
          />
        </div>
      </div>

      <div class="glass-panel rounded-3xl border border-chocolate-800 overflow-x-auto">
        <table class="w-full text-left text-xs text-cream-200">
          <thead class="bg-chocolate-900/80 text-cream-400 uppercase text-[10px] tracking-wider border-b border-chocolate-800">
            <tr>
              <th class="p-4">Member</th>
              <th class="p-4">Role</th>
              <th class="p-4">Status</th>
              <th class="p-4">Joined Date</th>
              <th class="p-4 text-right">Administrative Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-chocolate-800/60">
            <tr v-for="member in filteredMembers" :key="member.id" class="hover:bg-chocolate-900/40">
              <td class="p-4 flex items-center gap-3">
                <img :src="member.avatar_url" class="w-9 h-9 rounded-full object-cover border border-chocolate-700" />
                <div>
                  <p class="font-bold text-cream-50">{{ member.full_name }}</p>
                  <p class="text-[11px] text-mint-400">@{{ member.username }}</p>
                </div>
              </td>
              <td class="p-4">
                <select 
                  :value="member.role || 'member'" 
                  :disabled="member.username === 'vipul' || !auth.isSuperAdmin"
                  @change="handleRoleChange(member.id, $event)"
                  class="bg-chocolate-900 border border-chocolate-700 text-cream-100 rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-mint-400 disabled:opacity-50"
                >
                  <option value="member">Member</option>
                  <option value="moderator">Moderator</option>
                  <option value="admin">Admin</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </td>
              <td class="p-4">
                <span 
                  class="px-2 py-0.5 rounded-full text-[10px] font-bold"
                  :class="member.is_suspended ? 'bg-rose-500/20 text-rose-300' : 'bg-mint-500/20 text-mint-400'"
                >
                  {{ member.is_suspended ? 'SUSPENDED' : 'ACTIVE' }}
                </span>
              </td>
              <td class="p-4 text-cream-400">
                {{ new Date(member.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) }}
              </td>
              <td class="p-4 text-right">
                <button 
                  v-if="member.username !== 'vipul' && (auth.isSuperAdmin || auth.userRole === 'admin')"
                  @click="runAdminAction(() => adminStore.toggleSuspendMember(member.id))"
                  class="px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors"
                  :class="member.is_suspended ? 'bg-mint-500/20 text-mint-400 hover:bg-mint-500/30' : 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/30'"
                >
                  {{ member.is_suspended ? 'Restore Account' : 'Suspend' }}
                </button>
                <span v-else class="text-[10px] uppercase font-bold text-amber-400">
                  Founder
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- TAB 3: INVITATIONS -->
    <div v-if="activeTab === 'invitations'" class="space-y-6 animate-fade-scale">
      <div class="flex items-center justify-between">
        <h3 class="font-display font-bold text-base text-cream-50">Active Circle Invitation Keys</h3>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div 
          v-for="inv in adminStore.invitations" 
          :key="inv.id"
          class="glass-panel rounded-2xl p-5 border border-chocolate-800 space-y-3"
        >
          <div class="flex items-center justify-between">
            <span class="font-mono text-sm font-bold text-mint-400 tracking-wider bg-chocolate-900 px-3 py-1 rounded-xl border border-chocolate-700">
              {{ inv.code }}
            </span>
            <span 
              class="text-[10px] font-bold px-2 py-0.5 rounded-full"
              :class="inv.status === 'active' ? 'bg-mint-500/20 text-mint-400' : 'bg-rose-500/20 text-rose-300'"
            >
              {{ inv.status.toUpperCase() }}
            </span>
          </div>

          <p v-if="inv.notes" class="text-xs text-cream-300 font-medium">{{ inv.notes }}</p>

          <div class="flex items-center justify-between text-xs text-cream-400 pt-2 border-t border-chocolate-800">
            <span>Used: {{ inv.current_uses }} / {{ inv.max_uses }} times</span>
            <button 
              v-if="inv.status === 'active'"
              @click="runAdminAction(() => adminStore.revokeInvitation(inv.id))"
              class="text-xs text-rose-400 hover:underline font-semibold"
            >
              Revoke Key
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- TAB 4: MODERATION REPORTS -->
    <div v-if="activeTab === 'reports'" class="space-y-6 animate-fade-scale">
      <h3 class="font-display font-bold text-base text-cream-50">Flagged Content & User Reports</h3>

      <div v-if="adminStore.reports.length > 0" class="space-y-4">
        <div 
          v-for="rep in adminStore.reports" 
          :key="rep.id"
          class="glass-panel rounded-2xl p-5 border border-chocolate-800 space-y-3"
        >
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-rose-400 uppercase tracking-wide">
              Reported Entity: {{ rep.entity_type }} ({{ rep.entity_id }})
            </span>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300">
              {{ rep.status.toUpperCase() }}
            </span>
          </div>

          <p class="text-xs text-cream-100"><strong>Reason:</strong> {{ rep.reason }}</p>

          <div class="flex items-center justify-end gap-2 pt-2 border-t border-chocolate-800">
            <button 
              @click="runAdminAction(() => adminStore.resolveReport(rep.id, 'dismissed'))"
              class="px-3 py-1.5 rounded-xl bg-chocolate-800 text-cream-300 text-xs font-medium hover:bg-chocolate-700"
            >
              Dismiss
            </button>
            <button 
              @click="runAdminAction(() => adminStore.resolveReport(rep.id, 'resolved', 'Content removed by staff'))"
              class="px-3 py-1.5 rounded-xl bg-rose-500 text-white text-xs font-bold hover:bg-rose-600"
            >
              Remove & Resolve
            </button>
          </div>
        </div>
      </div>

      <div v-else class="text-center py-12 glass-panel rounded-3xl border border-chocolate-800">
        <p class="text-xs text-cream-400">🎉 All clean! No pending reports in the circle.</p>
      </div>
    </div>

    <!-- TAB 5: BROADCAST ANNOUNCEMENTS -->
    <div v-if="activeTab === 'announcements'" class="space-y-6 animate-fade-scale">
      <div class="glass-panel rounded-3xl p-6 border border-chocolate-800 space-y-4 max-w-2xl">
        <h3 class="font-display font-bold text-base text-cream-50 flex items-center gap-2">
          <Megaphone class="w-5 h-5 text-amber-400" />
          Broadcast Official Announcement
        </h3>
        
        <div class="space-y-3">
          <div>
            <label class="text-xs text-cream-300 font-medium block mb-1">Headline</label>
            <input v-model="annTitle" type="text" placeholder="e.g. VIP Meetup next Sunday at Vipul's!" class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl px-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400" />
          </div>

          <div>
            <label class="text-xs text-cream-300 font-medium block mb-1">Priority</label>
            <select v-model="annPriority" class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl px-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400">
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="urgent">Urgent Announcement</option>
            </select>
          </div>

          <div>
            <label class="text-xs text-cream-300 font-medium block mb-1">Message Content</label>
            <textarea v-model="annContent" rows="4" placeholder="Enter official community announcement..." class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl px-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400 resize-none"></textarea>
          </div>

          <button @click="handleAddAnnouncement" :disabled="!annTitle.trim() || !annContent.trim()" class="px-5 py-2.5 rounded-xl bg-mint-500 text-chocolate-950 font-bold text-xs shadow-glow-mint disabled:opacity-50">
            Publish & Broadcast
          </button>
        </div>
      </div>
    </div>

    <!-- TAB 6: AUDIT TRAIL -->
    <div v-if="activeTab === 'audit'" class="space-y-6 animate-fade-scale">
      <h3 class="font-display font-bold text-base text-cream-50">Immutable Security Audit Logs</h3>
      <div class="glass-panel rounded-3xl border border-chocolate-800 divide-y divide-chocolate-800/60">
        <div v-for="log in adminStore.auditLogs" :key="log.id" class="p-4 flex items-center justify-between text-xs">
          <div>
            <span class="font-mono text-mint-400 font-bold mr-2">[{{ log.action }}]</span>
            <span class="text-cream-200">{{ log.target_type }} {{ log.target_id || '' }}</span>
            <p v-if="log.details" class="text-[11px] text-cream-400/80 mt-0.5 font-mono">
              {{ JSON.stringify(log.details) }}
            </p>
          </div>
          <span class="text-[10px] text-cream-400/60">
            {{ new Date(log.created_at).toLocaleTimeString() }}
          </span>
        </div>
      </div>
    </div>

  </div>
</template>
