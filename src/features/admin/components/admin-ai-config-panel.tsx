'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import {
  IconKey,
  IconRefresh,
  IconCheck,
  IconX,
  IconActivity,
  IconShieldLock,
  IconBolt,
  IconCpu
} from '@tabler/icons-react';

// ─────────────────────────────────────────────────────────
// Types matched with `/api/admin/ai/gemini-keys`
// ─────────────────────────────────────────────────────────

interface ModelStatusEnriched {
  slot: number;
  alias: string;
  isActive: boolean;
  healthScore: number;
  totalRequests: number;
  totalErrors: number;
  errorRate: number;
  isRateLimited: boolean;
  rateLimitUntil: string | null;
  lastUsedAt: string | null;
  keyConfigured: boolean;
  dbId: string | null;
}

interface OpenRouterResponse {
  slots: ModelStatusEnriched[];
  strategy: string;
  models: Record<string, string>;
  totalKeys: number;
  healthyKeys: number;
}

// ─────────────────────────────────────────────────────────
// Circular Health Gauge Component
// ─────────────────────────────────────────────────────────

function HealthGauge({ score }: { score: number }) {
  const percentage = Math.round(score * 100);
  const radius = 24;
  const strokeWidth = 5;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - score * circumference;

  const getHealthColor = () => {
    if (score >= 0.8) return 'stroke-emerald-400 drop-shadow-[0_0_6px_rgba(52,211,153,0.4)]';
    if (score >= 0.4) return 'stroke-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.4)]';
    return 'stroke-rose-500 drop-shadow-[0_0_6px_rgba(244,63,94,0.5)]';
  };

  const getHealthTextColor = () => {
    if (score >= 0.8) return 'text-emerald-400';
    if (score >= 0.4) return 'text-amber-400';
    return 'text-rose-500';
  };

  return (
    <div className='relative flex items-center justify-center h-16 w-16'>
      <svg className='transform -rotate-90 w-full h-full'>
        {/* Background track */}
        <circle
          cx='32'
          cy='32'
          r={radius}
          strokeWidth={strokeWidth}
          stroke='rgba(255,255,255,0.06)'
          fill='transparent'
        />
        {/* Progress path */}
        <motion.circle
          cx='32'
          cy='32'
          r={radius}
          strokeWidth={strokeWidth}
          className={`${getHealthColor()} transition-colors duration-500`}
          fill='transparent'
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1, ease: 'easeOut' }}
          strokeLinecap='round'
        />
      </svg>
      <div className={`absolute text-center flex flex-col items-center justify-center`}>
        <span className={`text-[12px] font-bold tracking-tighter ${getHealthTextColor()}`}>
          {percentage}%
        </span>
        <span className='text-[7px] text-zinc-500 uppercase tracking-widest leading-none font-semibold'>
          health
        </span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────

export function AdminAiConfigPanel() {
  const queryClient = useQueryClient();
  const [testingSlots, setTestingSlots] = useState<Record<number, boolean>>({});
  const [testResults, setTestResults] = useState<
    Record<number, { ok: boolean; latencyMs?: number; error?: string }>
  >({});
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fetch pool data from `/api/admin/ai/gemini-keys` (re-routed backend)
  const {
    data: poolData,
    isLoading,
    isError,
    error,
    refetch
  } = useQuery<OpenRouterResponse>({
    queryKey: ['admin-gemini-pool'],
    queryFn: async () => {
      const res = await fetch('/api/admin/ai/gemini-keys');
      if (!res.ok) {
        let msg = 'Failed to fetch OpenRouter status';
        try {
          const data = await res.json();
          if (data.error) msg = `${msg}: ${data.error}`;
        } catch {}
        throw new Error(msg);
      }
      return res.json();
    },
    refetchInterval: 30000
  });

  // Test mutation
  const handleTestKey = async (slot: number) => {
    setTestingSlots((prev) => ({ ...prev, [slot]: true }));
    setTestResults((prev) => {
      const copy = { ...prev };
      delete copy[slot];
      return copy;
    });

    try {
      const res = await fetch('/api/admin/ai/gemini-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slot })
      });
      const data = await res.json();

      setTestResults((prev) => ({
        ...prev,
        [slot]: {
          ok: data.ok,
          latencyMs: data.latencyMs,
          error: data.error
        }
      }));

      if (data.ok) {
        toast.success(`Model slot #${slot} test succeeded! Latency: ${data.latencyMs}ms`);
        void refetch();
      } else {
        toast.error(`Model slot #${slot} test failed: ${data.error || 'Unknown error'}`);
      }
    } catch (err) {
      setTestResults((prev) => ({
        ...prev,
        [slot]: {
          ok: false,
          error: err instanceof Error ? err.message : 'Connection failed'
        }
      }));
      toast.error(`Model slot #${slot} connection failed`);
    } finally {
      setTestingSlots((prev) => ({ ...prev, [slot]: false }));
    }
  };

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await refetch();
    setTimeout(() => setIsRefreshing(false), 600);
    toast.success('OpenRouter Engine Status Refreshed');
  };

  if (isError) {
    return (
      <div className='flex flex-col items-center justify-center min-h-[400px] gap-5 p-8 border border-white/5 bg-zinc-950/40 backdrop-blur-xl rounded-2xl max-w-xl mx-auto text-center'>
        <div className='h-16 w-16 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center'>
          <IconActivity className='h-8 w-8 text-rose-500 animate-pulse' />
        </div>
        <div className='space-y-2'>
          <h2 className='text-xl font-bold text-white tracking-tight'>
            Failed to Load OpenRouter Config
          </h2>
          <p className='text-sm text-zinc-400 leading-relaxed'>
            {error instanceof Error
              ? error.message
              : 'An error occurred while connecting to the OpenRouter Dashboard API.'}
          </p>
        </div>
        <Button
          onClick={() => void refetch()}
          className='bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-lg shadow-blue-500/20 gap-2 h-10 px-5'
        >
          <IconRefresh className='h-4 w-4' />
          Retry Connection
        </Button>
      </div>
    );
  }

  if (isLoading || !poolData) {
    return (
      <div className='flex flex-col items-center justify-center min-h-[400px] gap-3'>
        <IconRefresh className='h-8 w-8 text-blue-500 animate-spin' />
        <p className='text-zinc-400 text-sm animate-pulse'>Loading OpenRouter Control Panel...</p>
      </div>
    );
  }

  const {
    slots = [],
    strategy = 'Dynamic Rotation Pool',
    models = {},
    totalKeys = 0,
    healthyKeys = 0
  } = poolData;

  return (
    <div className='space-y-8 pb-12 text-white'>
      {/* Hero Header Section */}
      <div className='flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-white/5 pb-6'>
        <div>
          <div className='flex items-center gap-2 text-blue-400 text-xs font-semibold tracking-wider uppercase mb-1'>
            <IconShieldLock className='h-4 w-4' />
            AI Operations & Security
          </div>
          <h1 className='text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-zinc-200 to-zinc-500 bg-clip-text text-transparent'>
            OpenRouter Control Center & Cost Dashboard
          </h1>
          <p className='text-sm text-zinc-400 mt-1 max-w-xl'>
            Exclusive high-availability OpenRouter rotation engine. Cycles requests dynamically,
            measures real-world error rates from logs, and runs zero-cost free models.
          </p>
        </div>

        <div className='flex items-center gap-2'>
          <Button
            variant='outline'
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            className='border-white/10 bg-zinc-900/60 hover:bg-zinc-800 text-white font-medium hover:border-white/20 transition-all gap-1.5 h-10 px-4'
          >
            <IconRefresh className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh Engine
          </Button>
        </div>
      </div>

      {/* Overview Analytics Grid */}
      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        {/* Core Provider Mode */}
        <Card className='border-white/10 bg-zinc-950/40 backdrop-blur-xl relative overflow-hidden'>
          <div className='absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl -mr-4 -mt-4' />
          <CardContent className='p-5 flex flex-col justify-between h-full min-h-[110px]'>
            <div className='flex justify-between items-start'>
              <span className='text-xs font-semibold text-zinc-400 uppercase tracking-wider'>
                AI Integration Core
              </span>
              <Badge className='bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium'>
                OpenRouter Only
              </Badge>
            </div>
            <div>
              <div className='text-2xl font-bold tracking-tight mt-3 flex items-center gap-1.5 text-zinc-100'>
                <IconCpu className='h-5 w-5 text-blue-500' />
                OpenRouter AI
              </div>
              <p className='text-[11px] text-zinc-500 mt-1'>Google Gemini pool fully removed</p>
            </div>
          </CardContent>
        </Card>

        {/* API Key Configured Status */}
        <Card className='border-white/10 bg-zinc-950/40 backdrop-blur-xl relative overflow-hidden'>
          <div className='absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl -mr-4 -mt-4' />
          <CardContent className='p-5 flex flex-col justify-between h-full min-h-[110px]'>
            <div className='flex justify-between items-start'>
              <span className='text-xs font-semibold text-zinc-400 uppercase tracking-wider'>
                OpenRouter Key
              </span>
              <Badge
                className={
                  slots[0]?.keyConfigured
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                }
              >
                {slots[0]?.keyConfigured ? 'Configured' : 'Missing'}
              </Badge>
            </div>
            <div>
              <div className='text-2xl font-bold tracking-tight mt-3 text-zinc-100 flex items-baseline gap-1'>
                100%
                <span className='text-xs font-normal text-zinc-500'>uptime capacity</span>
              </div>
              <p className='text-[11px] text-zinc-500 mt-1'>Ready to serve zero-cost requests</p>
            </div>
          </CardContent>
        </Card>

        {/* Load balancing strategy */}
        <Card className='border-white/10 bg-zinc-950/40 backdrop-blur-xl relative overflow-hidden'>
          <div className='absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-full blur-2xl -mr-4 -mt-4' />
          <CardContent className='p-5 flex flex-col justify-between h-full min-h-[110px]'>
            <div className='flex justify-between items-start'>
              <span className='text-xs font-semibold text-zinc-400 uppercase tracking-wider'>
                Rotation Strategy
              </span>
              <IconRefresh className='h-4 w-4 text-purple-400 animate-spin-slow' />
            </div>
            <div>
              <div className='text-2xl font-bold tracking-tight mt-3 text-purple-400 capitalize'>
                Failover Rotation
              </div>
              <p className='text-[11px] text-zinc-500 mt-1 truncate max-w-full'>
                Cycles models dynamically if one limits or errors
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Fallback models config */}
        <Card className='border-white/10 bg-zinc-950/40 backdrop-blur-xl relative overflow-hidden'>
          <div className='absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl -mr-4 -mt-4' />
          <CardContent className='p-5 flex flex-col justify-between h-full min-h-[110px]'>
            <div className='flex justify-between items-start'>
              <span className='text-xs font-semibold text-zinc-400 uppercase tracking-wider'>
                Active Slots
              </span>
              <IconBolt className='h-4 w-4 text-amber-400' />
            </div>
            <div className='mt-3'>
              <div
                className='text-xs font-mono text-zinc-300 truncate'
                title={models.FLASH || 'openrouter/owl-alpha'}
              >
                ⚡ {models.FLASH || 'openrouter/owl-alpha'}
              </div>
              <div
                className='text-xs font-mono text-zinc-400 truncate mt-0.5'
                title={models.PRO || 'google/gemma-4-31b-it:free'}
              >
                💎 {models.PRO || 'google/gemma-4-31b-it:free'}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Failover Workflow Flowchart (Premium UI Graphic) */}
      <Card className='border-white/10 bg-zinc-950/30 backdrop-blur-xl relative overflow-hidden'>
        <div className='absolute inset-0 bg-gradient-to-r from-blue-500/5 via-transparent to-transparent pointer-events-none' />
        <CardHeader className='pb-2'>
          <CardTitle className='text-lg font-bold flex items-center gap-2'>
            <IconActivity className='text-blue-400 h-5 w-5 animate-pulse' />
            Active OpenRouter Request & Model Rotation Failover Pipeline
          </CardTitle>
          <CardDescription className='text-zinc-400 text-xs'>
            Dynamic request cycle visualization detailing how Client Context, Dynamic Safety
            Scoring, and OpenRouter Free Models protect your API quotas.
          </CardDescription>
        </CardHeader>
        <CardContent className='py-6 px-4 md:px-8'>
          <div className='flex flex-col lg:flex-row items-center justify-between gap-4 text-center'>
            {/* Step 1 */}
            <div className='flex flex-col items-center bg-zinc-900/60 border border-white/5 rounded-xl p-4 w-full lg:w-1/5 relative group hover:border-blue-500/20 transition-all'>
              <div className='h-8 w-8 rounded-full bg-blue-500/10 border border-blue-500/30 flex items-center justify-center mb-2'>
                <span className='text-xs font-extrabold text-blue-400'>01</span>
              </div>
              <div className='text-xs font-bold text-zinc-200'>Client Payload</div>
              <div className='text-[10px] text-zinc-500 mt-1'>
                App UI, Coach Chat, or Dynamic Goal Generator
              </div>
            </div>

            <div className='text-zinc-600 lg:rotate-0 rotate-90 font-bold text-sm'>➔</div>

            {/* Step 2 */}
            <div className='flex flex-col items-center bg-zinc-900/60 border border-white/5 rounded-xl p-4 w-full lg:w-1/5 relative hover:border-blue-500/20 transition-all'>
              <div className='h-8 w-8 rounded-full bg-blue-500/10 border border-blue-500/30 flex items-center justify-center mb-2'>
                <span className='text-xs font-extrabold text-blue-400'>02</span>
              </div>
              <div className='text-xs font-bold text-zinc-200'>Dynamic Prompter</div>
              <div className='text-[10px] text-zinc-500 mt-1'>
                Builds personalized system instructions via Client DB context
              </div>
            </div>

            <div className='text-zinc-600 lg:rotate-0 rotate-90 font-bold text-sm'>➔</div>

            {/* Step 3 */}
            <div className='flex flex-col items-center bg-zinc-900/60 border border-white/5 rounded-xl p-4 w-full lg:w-1/5 relative hover:border-blue-500/20 transition-all'>
              <div className='h-8 w-8 rounded-full bg-purple-500/10 border border-purple-500/30 flex items-center justify-center mb-2'>
                <span className='text-xs font-extrabold text-purple-400'>03</span>
              </div>
              <div className='text-xs font-bold text-purple-400'>Model Router</div>
              <div className='text-[10px] text-zinc-500 mt-1'>
                Selects primary model with fallback rotation pool
              </div>
            </div>

            <div className='text-zinc-600 lg:rotate-0 rotate-90 font-bold text-sm'>➔</div>

            {/* Step 4 */}
            <div className='flex flex-col items-center bg-zinc-900/60 border border-white/5 rounded-xl p-4 w-full lg:w-1/5 relative hover:border-emerald-500/20 transition-all'>
              <div className='h-8 w-8 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mb-2'>
                <span className='text-xs font-extrabold text-emerald-400'>04</span>
              </div>
              <div className='text-xs font-bold text-zinc-200'>Execute Model</div>
              <div className='text-[10px] text-zinc-500 mt-1'>
                If model fails, immediately try next free fallback model
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Individual Key Slots Dashboard */}
      <div className='space-y-4'>
        <div className='flex items-center justify-between'>
          <h2 className='text-xl font-bold tracking-tight flex items-center gap-2'>
            <IconKey className='text-blue-500 h-5 w-5' />
            Configured OpenRouter Model Pool
          </h2>
          <span className='text-xs text-zinc-500 bg-zinc-900 px-2 py-1 rounded-full border border-white/5'>
            Dynamic pool enabled
          </span>
        </div>

        <div className='grid gap-5 md:grid-cols-2 lg:grid-cols-3'>
          {slots.map((keySlot) => {
            const hasKey = keySlot.keyConfigured;
            const testResult = testResults[keySlot.slot];
            const isTesting = testingSlots[keySlot.slot];

            return (
              <motion.div
                key={keySlot.slot}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: keySlot.slot * 0.05 }}
              >
                <Card
                  className={`relative overflow-hidden transition-all duration-300 border backdrop-blur-xl h-full flex flex-col justify-between border-white/10 bg-zinc-950/60 hover:border-white/20 hover:shadow-[0_4px_25px_rgba(0,0,0,0.4)]`}
                >
                  <div className='absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-blue-500/60 via-indigo-500/60 to-cyan-500/60' />

                  <CardHeader className='pb-3 pt-5'>
                    <div className='flex justify-between items-start'>
                      <div className='space-y-1'>
                        <div className='flex items-center gap-2'>
                          <span className='text-xs font-extrabold px-2 py-0.5 rounded-full bg-zinc-800 border border-white/10 text-zinc-300'>
                            Slot #{keySlot.slot}
                          </span>
                          <Badge className='bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px]'>
                            Active
                          </Badge>
                        </div>
                        <h3 className='font-bold text-md text-white mt-2 tracking-tight truncate max-w-[200px]'>
                          {keySlot.alias}
                        </h3>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className='space-y-4 pt-0 pb-5 flex-grow flex flex-col justify-between'>
                    <>
                      <div className='flex items-center justify-between bg-white/2 rounded-xl p-3 border border-white/5'>
                        <div className='space-y-0.5'>
                          <div className='text-[10px] text-zinc-500 uppercase font-bold tracking-wider'>
                            Health status
                          </div>
                          <div className='text-xs text-zinc-300'>
                            {keySlot.healthScore >= 0.8
                              ? 'Optimal Capacity'
                              : keySlot.healthScore >= 0.4
                                ? 'Degraded'
                                : 'Critical Failure'}
                          </div>
                        </div>
                        <HealthGauge score={keySlot.healthScore} />
                      </div>

                      {/* Usage statistics list */}
                      <div className='text-xs space-y-1.5 text-zinc-300'>
                        <div className='flex justify-between border-b border-white/5 pb-1'>
                          <span className='text-zinc-500'>Model ID</span>
                          <span className='font-mono text-[10px] text-zinc-400 max-w-[150px] truncate'>
                            {keySlot.dbId}
                          </span>
                        </div>
                        <div className='flex justify-between border-b border-white/5 pb-1'>
                          <span className='text-zinc-500'>Total API Calls</span>
                          <span className='font-medium'>{keySlot.totalRequests}</span>
                        </div>
                        <div className='flex justify-between border-b border-white/5 pb-1'>
                          <span className='text-zinc-500'>Total Errors</span>
                          <span className='font-medium text-rose-400'>{keySlot.totalErrors}</span>
                        </div>
                        <div className='flex justify-between border-b border-white/5 pb-1'>
                          <span className='text-zinc-500'>Error rate</span>
                          <span
                            className={`font-medium ${keySlot.errorRate > 0.2 ? 'text-red-400' : 'text-zinc-300'}`}
                          >
                            {Math.round(keySlot.errorRate * 100)}%
                          </span>
                        </div>
                        <div className='flex justify-between pb-1'>
                          <span className='text-zinc-500'>Uptime State</span>
                          <span className='text-[10px] text-emerald-400 font-semibold'>ONLINE</span>
                        </div>
                      </div>

                      {/* Test outputs */}
                      {testResult && (
                        <div
                          className={`p-2.5 rounded-lg text-xs mt-2 flex gap-2 items-start ${
                            testResult.ok
                              ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                              : 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
                          }`}
                        >
                          {testResult.ok ? (
                            <>
                              <IconCheck className='h-4 w-4 shrink-0 mt-0.5' />
                              <div>
                                <span className='font-semibold'>Ping success!</span> Latency:{' '}
                                <span className='font-mono'>{testResult.latencyMs}ms</span>
                              </div>
                            </>
                          ) : (
                            <>
                              <IconX className='h-4 w-4 shrink-0 mt-0.5' />
                              <div className='break-all font-mono text-[10px]'>
                                <span className='font-bold'>Ping failed:</span> {testResult.error}
                              </div>
                            </>
                          )}
                        </div>
                      )}

                      {/* Slot Buttons */}
                      <div className='pt-2'>
                        <Button
                          variant='secondary'
                          onClick={() => handleTestKey(keySlot.slot)}
                          disabled={isTesting || !keySlot.isActive}
                          className='w-full bg-zinc-900 hover:bg-zinc-800 text-white border border-white/5 h-9 text-xs transition-colors flex items-center justify-center gap-1.5'
                        >
                          {isTesting ? (
                            <>
                              <IconRefresh className='h-3.5 w-3.5 animate-spin' />
                              Pinging Model...
                            </>
                          ) : (
                            <>
                              <IconBolt className='h-3.5 w-3.5 text-blue-400' />
                              Test Latency
                            </>
                          )}
                        </Button>
                      </div>
                    </>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Informational Safety & Notice */}
      <Card className='border-white/5 bg-zinc-950/20 backdrop-blur-xl'>
        <CardContent className='p-4 text-xs text-zinc-400 space-y-2'>
          <div className='flex items-center gap-2 text-zinc-300 font-semibold mb-1'>
            <IconShieldLock className='h-4 w-4 text-blue-500' />
            OpenRouter AI Security & Compliance Info
          </div>
          <p>
            🔒 <strong className='text-zinc-300'>Secure API Credentials:</strong> Your OpenRouter
            API key is loaded securely from server environment variables (`.env.local`). The key is
            strictly handled on the backend and is never exposed or delivered to client browsers.
          </p>
          <p>
            🔄 <strong className='text-zinc-300'>Graceful Failovers:</strong> If a specific model is
            rate-limited or unavailable, the system automatically falls back and rotates down the
            configured pool, ensuring 100% app uptime and robust plan generations.
          </p>
          <p>
            💡 <strong className='text-zinc-300'>Zero Cost Architecture:</strong> Fully optimized
            for Free Tier models to ensure you have lifetime free generations with high context
            length (up to 1M tokens) and maximum processing speed.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
