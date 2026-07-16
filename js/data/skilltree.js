/* ════════════════════════════════════════════════
   OPSBREAKER — SKILL TREE DATA
   Progressive category unlock system
   ════════════════════════════════════════════════ */

'use strict';

const SKILL_TREE = {
  categories: [
    {
      id: 'linux-basics',
      name: 'Linux Basics',
      icon: '🐧',
      description: 'Filesystem, processes, permissions, services',
      requiredToUnlock: null,
      requiredCompletions: 0,
      row: 0, col: 1,
    },
    {
      id: 'networking',
      name: 'Networking',
      icon: '🌐',
      description: 'DNS, TCP/IP, firewall, routing',
      requiredToUnlock: 'linux-basics',
      requiredCompletions: 2,
      row: 1, col: 0,
    },
    {
      id: 'git',
      name: 'Git',
      icon: '🔀',
      description: 'Branching, merging, conflicts, recovery',
      requiredToUnlock: 'linux-basics',
      requiredCompletions: 2,
      row: 1, col: 1,
    },
    {
      id: 'databases',
      name: 'Databases',
      icon: '🗄️',
      description: 'MySQL/PostgreSQL ops, backups, replication',
      requiredToUnlock: 'linux-basics',
      requiredCompletions: 3,
      row: 1, col: 2,
    },
    {
      id: 'docker',
      name: 'Docker',
      icon: '🐳',
      description: 'Containers, images, volumes, compose',
      requiredToUnlock: 'networking',
      requiredCompletions: 2,
      row: 2, col: 0,
    },
    {
      id: 'cicd',
      name: 'CI/CD',
      icon: '⚙️',
      description: 'GitHub Actions, Jenkins, pipelines',
      requiredToUnlock: 'git',
      requiredCompletions: 2,
      row: 2, col: 1,
    },
    {
      id: 'ansible',
      name: 'Ansible',
      icon: '📜',
      description: 'Playbooks, inventory, roles, automation',
      requiredToUnlock: 'linux-basics',
      requiredCompletions: 3,
      row: 2, col: 2,
    },
    {
      id: 'security',
      name: 'Security',
      icon: '🛡️',
      description: 'SSH, firewall, TLS, hardening',
      requiredToUnlock: 'networking',
      requiredCompletions: 3,
      row: 3, col: 0,
    },
    {
      id: 'kubernetes',
      name: 'Kubernetes',
      icon: '☸️',
      description: 'Pods, services, deployments, configmaps',
      requiredToUnlock: 'docker',
      requiredCompletions: 2,
      row: 3, col: 0,
    },
    {
      id: 'monitoring',
      name: 'Monitoring',
      icon: '📊',
      description: 'Grafana, Prometheus, alerting',
      requiredToUnlock: 'docker',
      requiredCompletions: 2,
      row: 3, col: 1,
    },
    {
      id: 'terraform',
      name: 'Terraform',
      icon: '🏗️',
      description: 'State, providers, modules, IaC',
      requiredToUnlock: 'ansible',
      requiredCompletions: 2,
      row: 3, col: 2,
    },
    {
      id: 'dns-lb',
      name: 'DNS / Load Balancing',
      icon: '⚖️',
      description: 'DNS records, HAProxy, Nginx LB',
      requiredToUnlock: 'networking',
      requiredCompletions: 3,
      row: 4, col: 0,
    },
    {
      id: 'cloud',
      name: 'Cloud',
      icon: '☁️',
      description: 'AWS, GCP — generic cloud concepts',
      requiredToUnlock: 'terraform',
      requiredCompletions: 2,
      row: 4, col: 2,
    },
  ],

  isUnlocked(categoryId, categoryStats) {
    const node = this.categories.find(c => c.id === categoryId);
    if (!node) return false;
    if (!node.requiredToUnlock) return true;
    const prereqCount = (categoryStats[node.requiredToUnlock] || { count: 0 }).count;
    return prereqCount >= node.requiredCompletions;
  },

  getUnlockProgress(categoryId, categoryStats) {
    const node = this.categories.find(c => c.id === categoryId);
    if (!node || !node.requiredToUnlock) return { done: true, current: 0, required: 0, prereqName: '' };
    const prereq = this.categories.find(c => c.id === node.requiredToUnlock);
    const current = (categoryStats[node.requiredToUnlock] || { count: 0 }).count;
    return {
      done: current >= node.requiredCompletions,
      current,
      required: node.requiredCompletions,
      remaining: Math.max(0, node.requiredCompletions - current),
      prereqName: prereq ? prereq.name : node.requiredToUnlock,
    };
  },

  getCategoryName(categoryId) {
    const node = this.categories.find(c => c.id === categoryId);
    return node ? node.name : categoryId;
  },
};
