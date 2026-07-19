/* ════════════════════════════════════════════════
   OPSBREAKER — ACHIEVEMENTS
   ════════════════════════════════════════════════ */

'use strict';

const ACHIEVEMENTS = [
  // Starter
  { id: 'first_incident', icon: '⚡', name: 'First Responder',
    description: 'Resolve your first incident',
    condition: (stats) => stats.incidentsResolved >= 1 },
  { id: 'speedrun', icon: '🚀', name: 'Speed Runner',
    description: 'Resolve an incident with 75% SLA time remaining',
    condition: (stats) => stats.speedrun },
  { id: 'perfect_score', icon: '💯', name: 'Perfect Diagnosis',
    description: 'Score 100% on an incident (no wrong commands)',
    condition: (stats) => stats.perfectDiagnosis },

  // Category mastery
  { id: 'linux_master', icon: '🐧', name: 'Linux Master',
    description: 'Resolve 5 Linux incidents',
    condition: (stats) => (stats.categoryCounts?.['linux-basics'] || 0) >= 5 },
  { id: 'docker_wrangler', icon: '🐳', name: 'Docker Wrangler',
    description: 'Resolve 5 Docker incidents',
    condition: (stats) => (stats.categoryCounts?.['docker'] || 0) >= 5 },
  { id: 'k8s_navigator', icon: '☸️', name: 'K8s Navigator',
    description: 'Resolve 5 Kubernetes incidents',
    condition: (stats) => (stats.categoryCounts?.['kubernetes'] || 0) >= 5 },
  { id: 'network_surgeon', icon: '🌐', name: 'Network Surgeon',
    description: 'Resolve 5 networking incidents',
    condition: (stats) => (stats.categoryCounts?.['networking'] || 0) >= 5 },
  { id: 'git_wizard', icon: '🔀', name: 'Git Wizard',
    description: 'Resolve 3 Git incidents',
    condition: (stats) => (stats.categoryCounts?.['git'] || 0) >= 3 },
  { id: 'db_admin', icon: '🗄️', name: 'Database Admin',
    description: 'Resolve 3 Database incidents',
    condition: (stats) => (stats.categoryCounts?.['databases'] || 0) >= 3 },
  { id: 'ansible_master', icon: '📜', name: 'Automation Engineer',
    description: 'Resolve 3 Ansible incidents',
    condition: (stats) => (stats.categoryCounts?.['ansible'] || 0) >= 3 },
  { id: 'terraform_expert', icon: '🏗️', name: 'IaC Expert',
    description: 'Resolve 3 Terraform incidents',
    condition: (stats) => (stats.categoryCounts?.['terraform'] || 0) >= 3 },
  { id: 'monitoring_pro', icon: '📊', name: 'Observability Pro',
    description: 'Resolve 3 Monitoring incidents',
    condition: (stats) => (stats.categoryCounts?.['monitoring'] || 0) >= 3 },
  { id: 'security_guard', icon: '🛡️', name: 'Security Guard',
    description: 'Resolve 3 Security incidents',
    condition: (stats) => (stats.categoryCounts?.['security'] || 0) >= 3 },
  { id: 'cloud_architect', icon: '☁️', name: 'Cloud Architect',
    description: 'Resolve 3 Cloud incidents',
    condition: (stats) => (stats.categoryCounts?.['cloud'] || 0) >= 3 },
  { id: 'cicd_expert', icon: '⚙️', name: 'Pipeline Expert',
    description: 'Resolve 3 CI/CD incidents',
    condition: (stats) => (stats.categoryCounts?.['cicd'] || 0) >= 3 },
  { id: 'lb_master', icon: '⚖️', name: 'Traffic Controller',
    description: 'Resolve 3 DNS/LB incidents',
    condition: (stats) => (stats.categoryCounts?.['dns-lb'] || 0) >= 3 },

  // Streaks
  { id: 'on_fire', icon: '🔥', name: 'On Fire',
    description: 'Achieve a 5-incident win streak',
    condition: (stats) => stats.streak >= 5 },
  { id: 'unstoppable', icon: '⚔️', name: 'Unstoppable',
    description: 'Achieve a 10-incident win streak',
    condition: (stats) => stats.streak >= 10 },

  // Milestones
  { id: 'level_5', icon: '⭐', name: 'Rising Star',
    description: 'Reach Engineer Level 5',
    condition: (stats) => stats.level >= 5 },
  { id: 'level_10', icon: '🌟', name: 'Expert Engineer',
    description: 'Reach Engineer Level 10',
    condition: (stats) => stats.level >= 10 },

  // Skill tree
  { id: 'unlock_5', icon: '🗺️', name: 'Explorer',
    description: 'Unlock 5 skill tree categories',
    condition: (stats) => {
      if (typeof SKILL_TREE === 'undefined') return false;
      const unlocked = SKILL_TREE.categories.filter(c => SKILL_TREE.isUnlocked(c.id, stats.categoryCounts || {})).length;
      return unlocked >= 5;
    }},
  { id: 'unlock_all', icon: '🏆', name: 'Full Stack Engineer',
    description: 'Unlock all skill tree categories',
    condition: (stats) => {
      if (typeof SKILL_TREE === 'undefined') return false;
      const unlocked = SKILL_TREE.categories.filter(c => SKILL_TREE.isUnlocked(c.id, stats.categoryCounts || {})).length;
      return unlocked >= SKILL_TREE.categories.length;
    }},

  // Special
  { id: 'all_categories', icon: '🎯', name: 'Renaissance Engineer',
    description: 'Resolve at least one incident in every category',
    condition: (stats) => {
      if (typeof SKILL_TREE === 'undefined') return false;
      return SKILL_TREE.categories.every(cat => (stats.categoryCounts?.[cat.id] || 0) >= 1);
    }},
];

const AchievementSystem = {
  unlocked: new Set(),

  init() {
    const saved = localStorage.getItem('opsbreaker-achievements');
    if (saved) this.unlocked = new Set(JSON.parse(saved));
  },

  check(stats) {
    const newly = [];
    for (const ach of ACHIEVEMENTS) {
      if (!this.unlocked.has(ach.id) && ach.condition(stats)) {
        this.unlocked.add(ach.id);
        newly.push(ach);
      }
    }
    if (newly.length > 0) this.save();
    return newly;
  },

  isUnlocked(id) { return this.unlocked.has(id); },

  save() {
    localStorage.setItem('opsbreaker-achievements', JSON.stringify([...this.unlocked]));
  },

  getAll() {
    return ACHIEVEMENTS.map(ach => ({ ...ach, unlocked: this.isUnlocked(ach.id) }));
  },

  reset() { this.unlocked.clear(); this.save(); },
};
