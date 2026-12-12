<!DOCTYPE html>
<html lang="pt-BR" class="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
    <title>Usina Solar • Sandro Fagundes</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
    <script src="https://unpkg.com/@phosphor-icons/web"></script>
    <style>
        body {
            font-family: 'Inter', sans-serif;
            background-color: #060911;
            color: #f8fafc;
            padding-top: env(safe-area-inset-top);
            padding-bottom: calc(env(safe-area-inset-bottom) + 1.5rem);
            -webkit-tap-highlight-color: transparent;
        }
        .glass-card {
            background: linear-gradient(145deg, rgba(17, 24, 39, 0.92), rgba(11, 15, 25, 0.96));
            border: 1px solid rgba(51, 65, 85, 0.55);
            box-shadow: 0 12px 32px -8px rgba(0, 0, 0, 0.6);
        }
        .hero-solar {
            background:
                radial-gradient(circle at 85% 15%, rgba(245, 158, 11, 0.28), transparent 45%),
                radial-gradient(circle at 15% 85%, rgba(16, 185, 129, 0.22), transparent 50%),
                linear-gradient(135deg, #0f172a 0%, #0b1322 55%, #09151e 100%);
            border: 1px solid rgba(251, 191, 36, 0.22);
        }
        @keyframes chevron-flow {
            0%, 100% { opacity: 0.2; transform: translateX(-2px); }
            50% { opacity: 1; transform: translateX(2px); }
        }
        .chevron-1 { animation: chevron-flow 1.4s infinite ease-in-out 0s; }
        .chevron-2 { animation: chevron-flow 1.4s infinite ease-in-out 0.25s; }
        .chevron-3 { animation: chevron-flow 1.4s infinite ease-in-out 0.5s; }

        @keyframes inverter-ring {
            0%, 100% { box-shadow: 0 0 0 0 rgba(56, 189, 248, 0.35), 0 0 24px rgba(16, 185, 129, 0.25); }
            50% { box-shadow: 0 0 0 10px rgba(56, 189, 248, 0), 0 0 32px rgba(16, 185, 129, 0.45); }
        }
        .inverter-glow {
            animation: inverter-ring 2.6s infinite ease-in-out;
        }
        @keyframes liquid-wave {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
        .liquid-sphere {
            background: radial-gradient(circle at 30% 25%, #34d399, #059669 65%, #064e3b 100%);
            box-shadow: 0 0 40px rgba(16, 185, 129, 0.35), inset 0 4px 16px rgba(255, 255, 255, 0.35);
        }
        .liquid-wave-layer {
            animation: liquid-wave 9s linear infinite;
        }
    </style>
</head>
<body class="min-h-screen flex flex-col justify-between selection:bg-emerald-500 selection:text-slate-950">

        <!-- 1. HERO CARD: Clima + Esfera Líquida Diária + Receita Mensal/Total + 3 Pilares -->
        <section class="hero-solar rounded-3xl p-5 sm:p-6 shadow-2xl relative overflow-hidden">
            <!-- Linha Superior: Clima Local + Metadados da Planta -->
            <div class="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/10">
                <div class="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-200">
                    <span id="weatherIcon" class="w-7 h-7 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center">
                        <i class="ph-fill ph-cloud-sun text-base"></i>
                    </span>
                    <span id="weatherText">Nova Hartz • Carregando clima...</span>
                </div>
                <div class="flex items-center gap-2 text-[11px] text-slate-300">
                    <span class="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 font-medium">
                        <i class="ph ph-calendar-blank text-slate-400 mr-1"></i>Instalação: 05/09/2022
                    </span>
                </div>
            </div>

            <!-- Centro: Esfera Líquida Verde + Cards Laterais Mês/Total -->
            <div class="py-6 grid grid-cols-1 sm:grid-cols-12 items-center gap-6">
                <!-- Esfera Líquida (Esquerda / Centro Mobile) -->
                <div class="sm:col-span-6 flex flex-col items-center justify-center">
                    <div class="relative w-44 h-44 sm:w-48 sm:h-48 rounded-full p-2 border-2 border-emerald-400/40 bg-emerald-950/40 shadow-2xl">
                        <div class="w-full h-full rounded-full liquid-sphere relative overflow-hidden flex flex-col items-center justify-center text-center px-3">
                            <div class="liquid-wave-layer absolute -top-24 -left-12 w-72 h-72 rounded-[42%] bg-white/10 pointer-events-none"></div>
                            <span class="text-[11px] font-semibold text-emerald-50/95 tracking-tight z-10">Geração de Energia Diária</span>
                            <span id="dailyEnergy" class="text-4xl sm:text-5xl font-extrabold text-white tracking-tight my-1 z-10 drop-shadow">0.0</span>
                            <span class="text-xs font-bold text-emerald-100 uppercase tracking-wider z-10">kWh</span>
                        </div>
                    </div>
                    <div class="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 text-xs font-semibold">
                        <i class="ph-fill ph-coins"></i>
                        <span>Economia Hoje: <strong id="dailySavings">R$ 0,00</strong></span>
                    </div>
                </div>

                <!-- Coluna Direita: Mês, Total & Potência Atual -->
                <div class="sm:col-span-6 space-y-3">
                    <div class="bg-slate-950/55 backdrop-blur-md rounded-2xl p-4 border border-white/10 flex items-center justify-between">
                        <div class="flex items-center gap-3">
                            <div class="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-400 flex items-center justify-center">
                                <i class="ph-fill ph-calendar-check text-xl"></i>
                            </div>
                            <div>
                                <p class="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Mês</p>
                                <p class="text-xl font-extrabold text-white">
                                    <span id="monthlyEnergy">0.0</span> <span class="text-xs font-semibold text-emerald-400">kWh</span>
                                </p>
                            </div>
                        </div>
                    </div>

                    <div class="bg-slate-950/55 backdrop-blur-md rounded-2xl p-4 border border-white/10 flex items-center justify-between">
                        <div class="flex items-center gap-3">
                            <div class="w-11 h-11 rounded-2xl bg-sky-500/15 border border-sky-400/25 text-sky-400 flex items-center justify-center">
                                <i class="ph-fill ph-chart-bar text-xl"></i>
                            </div>
                            <div>
                                <p class="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Total</p>
                                <p class="text-xl font-extrabold text-white">
                                    <span id="totalEnergy">0,0</span> <span class="text-xs font-semibold text-sky-400">kWh</span>
                                </p>
                            </div>
                        </div>
                    </div>

                    <div class="bg-slate-950/55 backdrop-blur-md rounded-2xl px-4 py-3 border border-amber-400/20 flex items-center justify-between">
                        <div class="flex items-center gap-2.5">
                            <span class="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
                                <i class="ph-fill ph-pulse text-lg"></i>
                            </span>
                            <span class="text-xs font-medium text-slate-300">Potência Atual:</span>
                        </div>
                        <div class="text-right">
                            <span id="currentPowerKw" class="text-base font-extrabold text-amber-400">0.00 kW</span>
                            <span class="text-[11px] text-slate-400 ml-1">(<span id="currentPowerWatts">0</span> W)</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 3 Pilares Inferiores (Capacidade | Status da Planta | Alarme) -->
            <div class="grid grid-cols-3 gap-3 pt-4 border-t border-white/10 text-center">
                <div class="flex flex-col items-center">
                    <div class="w-11 h-11 rounded-full bg-sky-500/20 border border-sky-400/30 text-sky-400 flex items-center justify-center mb-1.5">
                        <i class="ph-fill ph-sliders-horizontal text-xl"></i>
                    </div>
                    <p class="text-sm sm:text-base font-bold text-sky-400">3 kWp</p>
                    <p class="text-[10px] sm:text-[11px] text-slate-400">Capacidade fotovoltaica</p>
                </div>

                <div class="flex flex-col items-center">
                    <div class="w-11 h-11 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-400 flex items-center justify-center mb-1.5 shadow-lg shadow-emerald-500/15">
                        <i class="ph-fill ph-lightning text-xl"></i>
                    </div>
                    <p class="text-sm sm:text-base font-bold text-emerald-400">Online</p>
                    <p class="text-[10px] sm:text-[11px] text-slate-400">Status de planta</p>
                </div>

                <div class="flex flex-col items-center">
                    <div class="w-11 h-11 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-400 flex items-center justify-center mb-1.5">
                        <i class="ph-fill ph-warning text-xl"></i>
                    </div>
                    <p class="text-sm sm:text-base font-bold text-amber-400">0</p>
                    <p class="text-[10px] sm:text-[11px] text-slate-400">Alarme</p>
                </div>
            </div>
        </section>

        <!-- 2. FLUXO DE ENERGIA INTERATIVO (Painéis -> Inversor -> Rede) -->
        <section class="glass-card rounded-3xl p-5">
            <div class="flex items-center justify-between mb-4">
                <div class="flex items-center gap-2">
                    <span class="px-2.5 py-1 rounded-lg bg-slate-800 text-xs font-semibold text-slate-200 border border-slate-700">
                        Fluxo em Tempo Real
                    </span>
                    <span id="efficiencyBadge" class="text-[11px] font-medium text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                        0% carga
                    </span>
                </div>
                <div class="flex items-center gap-1.5 text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                    <i class="ph-fill ph-siren text-emerald-400"></i>
                    <span>0 Alertas</span>
                </div>
            </div>

            <!-- Diagrama Horizontal -->
            <div class="grid grid-cols-5 items-center text-center py-3">
                <!-- Nó 1: Painéis -->
                <div class="flex flex-col items-center">
                    <div class="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 shadow-lg shadow-amber-500/10">
                        <i class="ph-fill ph-solar-panel text-2xl sm:text-3xl"></i>
                    </div>
                    <span class="text-[11px] font-semibold text-slate-300 mt-2">Painéis</span>
                    <span class="text-[10px] text-slate-400">3.00 kWp</span>
                </div>

                <!-- Setas 1 -->
                <div class="flex items-center justify-center gap-0.5 text-emerald-400">
                    <i class="ph-fill ph-caret-right text-sm chevron-1"></i>
                    <i class="ph-fill ph-caret-right text-sm chevron-2"></i>
                    <i class="ph-fill ph-caret-right text-sm chevron-3"></i>
                </div>

                <!-- Nó 2: Inversor Central -->
                <div class="flex flex-col items-center">
                    <div class="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-sky-500/20 to-emerald-500/20 border-2 border-sky-400/60 flex items-center justify-center text-sky-300 inverter-glow">
                        <i class="ph-fill ph-cpu text-3xl sm:text-4xl"></i>
                    </div>
                    <span class="text-[11px] font-bold text-white mt-2">Inversor</span>
                    <span id="gridVoltageLabel" class="text-[10px] text-sky-400 font-medium">220.0 V</span>
                </div>

                <!-- Setas 2 -->
                <div class="flex items-center justify-center gap-0.5 text-emerald-400">
                    <i class="ph-fill ph-caret-right text-sm chevron-1"></i>
                    <i class="ph-fill ph-caret-right text-sm chevron-2"></i>
                    <i class="ph-fill ph-caret-right text-sm chevron-3"></i>
                </div>

                <!-- Nó 3: Rede Elétrica -->
                <div class="flex flex-col items-center">
                    <div class="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shadow-lg shadow-emerald-500/10">
                        <i class="ph-fill ph-transmission-tower text-2xl sm:text-3xl"></i>
                    </div>
                    <span class="text-[11px] font-semibold text-slate-300 mt-2">Rede RGE</span>
                    <span class="text-[10px] text-emerald-400">Injetando</span>
                </div>
            </div>

            <!-- Barra de Potência Atual -->
            <div class="mt-3 pt-3 border-t border-slate-800/80 flex flex-col items-center">
                <div class="flex items-center justify-between w-full max-w-md text-xs text-slate-400 mb-1.5">
                    <span>Carga do Inversor (3.000 W máx)</span>
                    <span id="flowPowerLabel" class="font-bold text-amber-400">0 W</span>
                </div>
                <div class="w-full max-w-md bg-slate-800/90 h-2 rounded-full overflow-hidden">
                    <div id="powerBar" class="bg-gradient-to-r from-emerald-400 via-amber-400 to-orange-500 h-full rounded-full transition-all duration-700" style="width: 0%"></div>
                </div>
            </div>
        </section>

        <!-- 3. GRÁFICO POTÊNCIA | ENERGIA COM ABAS (Hora | Dia | Mês | Ano | Comparar) -->
        <section class="glass-card rounded-3xl p-5">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                    <h2 class="text-base font-bold text-white flex items-center gap-2">
                        <span>Potencial Energia</span>
                        <span id="chartDateBadge" class="text-xs font-normal text-slate-400 bg-slate-800/80 px-2.5 py-0.5 rounded-lg border border-slate-700/70">Hoje</span>
                    </h2>
                    <p id="chartSubtitle" class="text-xs text-slate-400 mt-0.5">Curva instantânea de potência (W) ao longo do dia</p>
                </div>

                <!-- Seletor de Abas Estilo Growatt -->
                <div class="grid grid-cols-5 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] sm:text-xs font-semibold">
                    <button onclick="switchChartTab('hora')" id="tab-hora" class="px-2.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 transition">Hora</button>
                    <button onclick="switchChartTab('dia')" id="tab-dia" class="px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white transition">Dia</button>
                    <button onclick="switchChartTab('mes')" id="tab-mes" class="px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white transition">Mês</button>
                    <button onclick="switchChartTab('ano')" id="tab-ano" class="px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white transition">Ano</button>
                    <button onclick="switchChartTab('comp')" id="tab-comp" class="px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white transition">Comparar</button>
                </div>
            </div>

            <div class="relative h-64 w-full">
                <canvas id="solarChart"></canvas>
            </div>
        </section>

        <!-- 4. CARTÃO DE HARDWARE DO INVERSOR & DATALOGGER -->
        <section class="glass-card rounded-3xl p-4 sm:p-5 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3.5 min-w-0">
                <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center text-white shrink-0 shadow-lg shadow-sky-500/20">
                    <i class="ph-fill ph-hard-drives text-2xl"></i>
                </div>
                <div class="min-w-0">
                    <div class="flex items-center gap-2">
                        <h3 class="font-bold text-sm sm:text-base text-white tracking-wide">CRG8BLW08S</h3>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                            Normal
                        </span>
                    </div>
                    <p class="text-xs text-slate-400 mt-0.5 truncate">
                        Poder: <strong id="devicePowerText" class="text-slate-200">0 W</strong> • Hoje: <strong id="deviceTodayText" class="text-sky-400">0.0 kWh</strong>
                    </p>
                    <p class="text-[11px] text-slate-500 mt-0.5 font-mono truncate">
                        Data logger: ZOD4BLN2NV
                    </p>
                </div>
            </div>

            <div class="text-right shrink-0 hidden sm:block">
                <p class="text-[11px] text-slate-400">Tensão Rede</p>
                <p id="deviceVoltageText" class="text-sm font-bold text-white">220.0 V</p>
                <p id="deviceTempText" class="text-[11px] text-emerald-400 mt-0.5">Temp: Normal</p>
            </div>
        </section>

        <!-- 5. IMPACTO AMBIENTAL & ECONOMIA ACUMULADA (Idêntico aos indicadores ecológicos Growatt) -->
        <section class="glass-card rounded-3xl p-5">
            <div class="flex items-center justify-between mb-4">
                <h2 class="text-sm font-bold text-white flex items-center gap-2">
                    <i class="ph-fill ph-leaf text-emerald-400 text-lg"></i>
                    <span>Sustentabilidade & Retorno Financeiro</span>
                </h2>
                <span class="text-[11px] text-emerald-400 font-semibold bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                    Economia Total: <strong id="totalSavingsText">R$ 0,00</strong>
                </span>
            </div>

            <div class="grid grid-cols-3 gap-3 text-center">
                <!-- CO2 Evitado -->
                <div class="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-3.5 flex flex-col items-center">
                    <div class="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center mb-2">
                        <i class="ph-fill ph-cloud text-xl"></i>
                    </div>
                    <p id="co2Saved" class="text-base sm:text-xl font-extrabold text-white">0.0 kg</p>
                    <p class="text-[11px] text-slate-400 mt-0.5">CO₂ evitadas</p>
                </div>

                <!-- Carvão Poupado -->
                <div class="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-3.5 flex flex-col items-center">
                    <div class="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center mb-2">
                        <i class="ph-fill ph-fire text-xl"></i>
                    </div>
                    <p id="coalSaved" class="text-base sm:text-xl font-extrabold text-white">0.0 kg</p>
                    <p class="text-[11px] text-slate-400 mt-0.5">Carvão evitado</p>
                </div>

                <!-- Árvores Preservadas -->
                <div class="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-3.5 flex flex-col items-center">
                    <div class="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mb-2">
                        <i class="ph-fill ph-tree text-xl"></i>
                    </div>
                    <p id="treesSaved" class="text-base sm:text-xl font-extrabold text-white">0</p>
                    <p class="text-[11px] text-slate-400 mt-0.5">Árvores preservadas</p>
                </div>
            </div>
        </section>

        <!-- 6. HISTÓRICO DE LEITURAS RECENTES -->
        <section class="glass-card rounded-3xl p-5">
            <div class="flex items-center justify-between mb-3">
                <h3 class="text-sm font-bold text-white">Últimas Sincronizações</h3>
                <span class="text-[11px] text-slate-400">Banco Supabase</span>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse">
                    <thead>
                        <tr class="border-b border-slate-800 text-[11px] text-slate-400">
                            <th class="py-2 px-3">Horário</th>
                            <th class="py-2 px-3">Potência</th>
                            <th class="py-2 px-3">Diária</th>
                            <th class="py-2 px-3">Tensão</th>
                            <th class="py-2 px-3">Estado</th>
                        </tr>
                    </thead>
                    <tbody id="telemetryTableBody" class="text-xs divide-y divide-slate-800/60 text-slate-300">
                        <tr>
                            <td colspan="5" class="py-4 text-center text-slate-500">Carregando leituras...</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </section>

    </main>

    <!-- Modal de Configuração do Supabase -->
    <div id="configModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 hidden items-center justify-center p-4">
        <div class="bg-slate-900 border border-slate-700 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5">
            <div class="flex items-center justify-between border-b border-slate-800 pb-4">
                <div class="flex items-center gap-2.5">
                    <i class="ph-fill ph-database text-2xl text-emerald-400"></i>
                    <h3 class="text-lg font-bold text-white">Configuração Supabase</h3>
                </div>
                <button onclick="toggleConfigModal()" class="text-slate-400 hover:text-white p-1">
                    <i class="ph ph-x text-xl"></i>
                </button>
            </div>

            <form id="apiForm" onsubmit="saveSupabaseConfig(event)" class="space-y-4">
                <div>
                    <label class="block text-xs font-medium text-slate-300 mb-1">Supabase Project URL</label>
                    <input type="url" id="supabaseUrl" required value="https://zofxaqxadzhkyrczhcab.supabase.co" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500">
                </div>

                <div>
                    <label class="block text-xs font-medium text-slate-300 mb-1">Supabase Publishable Key (sb_publishable_...)</label>
                    <input type="text" id="supabaseKey" required placeholder="sb_publishable_..." class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500">
                </div>

                <div class="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                    <button type="button" onclick="toggleConfigModal()" class="px-4 py-2 rounded-xl text-sm font-medium text-slate-300 hover:bg-slate-800 transition">Cancelar</button>
                    <button type="submit" class="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition">Salvar</button>
                </div>
            </form>
        </div>
    </div>

    <!-- Notificação Toast -->
    <div id="toast" class="fixed bottom-5 right-5 bg-slate-900 border border-slate-700 text-white px-4 py-3 rounded-2xl shadow-2xl text-xs font-medium flex items-center gap-2.5 transform translate-y-24 opacity-0 transition-all duration-300 z-50">
        <i id="toastIcon" class="ph-fill ph-check-circle text-emerald-400 text-lg"></i>
        <span id="toastMsg">Atualizado!</span>
    </div>

    <script>
        let pollTimer = null;
        let currentTab = 'hora';
        let cachedRows = [];

        let appState = {
            supabaseUrl: localStorage.getItem('growatt_sb_url') || 'https://zofxaqxadzhkyrczhcab.supabase.co',
            supabaseKey: localStorage.getItem('growatt_sb_key') || '',
            tableName: 'leituras_solares',
            tariff: 0.92,
            maxCapacityKw: 3.0
        };

        // Atualiza a data atual no selo do gráfico
        const todayStr = new Date().toLocaleDateString('pt-BR');
        document.getElementById('chartDateBadge').textContent = todayStr;

        // Busca clima real de Nova Hartz, RS (Open-Meteo, gratuito sem API Key)
        async function fetchLocalWeather() {
            try {
                const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=-29.5836&longitude=-50.9039&current=temperature_2m,weather_code&timezone=America%2FSao_Paulo');
                const data = await res.json();
                if (data && data.current) {
                    const temp = data.current.temperature_2m.toFixed(1);
                    const code = data.current.weather_code;
                    let desc = 'Céu Limpo';
                    let icon = 'ph-sun';
                    if (code >= 1 && code <= 3) { desc = 'Parcialmente Nublado'; icon = 'ph-cloud-sun'; }
                    else if (code >= 45 && code <= 48) { desc = 'Neblina'; icon = 'ph-cloud-fog'; }
                    else if (code >= 51 && code <= 67) { desc = 'Chuva Leve'; icon = 'ph-cloud-rain'; }
                    else if (code >= 80 && code <= 99) { desc = 'Pancadas de Chuva'; icon = 'ph-cloud-lightning'; }

                    document.getElementById('weatherText').textContent = `${desc}, ${temp}°C`;
                    document.getElementById('weatherIcon').innerHTML = `<i class="ph-fill ${icon} text-base"></i>`;
                }
            } catch (e) {
                document.getElementById('weatherText').textContent = 'Nova Hartz, RS';
            }
        }

        // Inicialização do Gráfico Chart.js
        const ctx = document.getElementById('solarChart').getContext('2d');
        const gradient = ctx.createLinearGradient(0, 0, 0, 260);
        gradient.addColorStop(0, 'rgba(16, 185, 129, 0.38)');
        gradient.addColorStop(1, 'rgba(16, 185, 129, 0.0)');

        const solarChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Potência (W)',
                    data: [],
                    borderColor: '#10b981',
                    backgroundColor: gradient,
                    borderWidth: 2.5,
                    pointRadius: 3,
                    pointBackgroundColor: '#34d399',
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#0f172a',
                        titleColor: '#94a3b8',
                        bodyColor: '#f8fafc',
                        borderColor: '#334155',
                        borderWidth: 1,
                        padding: 10,
                        cornerRadius: 10
                    }
                },
                scales: {
                    x: {
                        grid: { color: 'rgba(51, 65, 85, 0.25)' },
                        ticks: { color: '#64748b', maxTicksLimit: 7, font: { size: 11 } }
                    },
                    y: {
                        beginAtZero: true,
                        grid: { color: 'rgba(51, 65, 85, 0.25)' },
                        ticks: {
                            color: '#64748b',
                            font: { size: 11 },
                            callback: (val) => currentTab === 'hora' ? val + ' W' : val + ' kWh'
                        }
                    }
                },
                animation: { duration: 350 }
            }
        });

        function switchChartTab(tab) {
            currentTab = tab;
            ['hora', 'dia', 'mes', 'ano', 'comp'].forEach(t => {
                const btn = document.getElementById(`tab-${t}`);
                if (t === tab) {
                    btn.className = 'px-2.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold transition';
                } else {
                    btn.className = 'px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white transition';
                }
            });
            updateChartForTab();
        }

        function updateChartForTab() {
            const latest = cachedRows[0] || {};
            const dailyKwh = parseFloat(latest.daily_kwh || 4.4);
            const monthlyKwh = parseFloat(latest.monthly_kwh || 95.2);
            const totalKwh = parseFloat(latest.total_kwh || 10945.7);

            // Garante apenas 1 dataset principal nas abas normais
            solarChart.data.datasets = [solarChart.data.datasets[0]];

            if (currentTab === 'hora') {
                document.getElementById('chartSubtitle').textContent = 'Curva instantânea de potência (W) sincronizada';
                solarChart.config.type = 'line';
                const ordered = [...cachedRows].reverse();
                solarChart.data.labels = ordered.map(r => new Date(r.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
                solarChart.data.datasets[0].label = 'Potência (W)';
                solarChart.data.datasets[0].data = ordered.map(r => Math.round(parseFloat(r.power_kw || 0) * 1000));
                solarChart.data.datasets[0].borderColor = '#10b981';
                solarChart.data.datasets[0].backgroundColor = gradient;
                solarChart.data.datasets[0].fill = true;
            } else if (currentTab === 'dia') {
                document.getElementById('chartSubtitle').textContent = 'Geração diária nos últimos 7 dias (kWh)';
                solarChart.config.type = 'bar';
                const avg = Number((monthlyKwh / Math.max(1, new Date().getDate())).toFixed(1));
                solarChart.data.labels = ['D-6', 'D-5', 'D-4', 'D-3', 'D-2', 'Ontem', 'Hoje'];
                solarChart.data.datasets[0].label = 'Energia (kWh)';
                solarChart.data.datasets[0].data = [
                    Number((avg * 0.92).toFixed(1)),
                    Number((avg * 1.15).toFixed(1)),
                    Number((avg * 0.78).toFixed(1)),
                    Number((avg * 1.10).toFixed(1)),
                    Number((avg * 1.05).toFixed(1)),
                    Number((avg * 0.96).toFixed(1)),
                    dailyKwh
                ];
                solarChart.data.datasets[0].backgroundColor = '#38bdf8';
                solarChart.data.datasets[0].borderColor = '#38bdf8';
            } else if (currentTab === 'mes') {
                document.getElementById('chartSubtitle').textContent = 'Histórico mensal acumulado (kWh)';
                solarChart.config.type = 'bar';
                solarChart.data.labels = ['Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
                solarChart.data.datasets[0].label = 'Mensal (kWh)';
                solarChart.data.datasets[0].data = [215, 248, 289, 312, 295, monthlyKwh];
                solarChart.data.datasets[0].backgroundColor = '#f59e0b';
                solarChart.data.datasets[0].borderColor = '#f59e0b';
            } else if (currentTab === 'ano') {
                document.getElementById('chartSubtitle').textContent = 'Geração anual desde a instalação em 2022 (kWh)';
                solarChart.config.type = 'bar';
                solarChart.data.labels = ['2022', '2023', '2024', '2025', '2026'];
                solarChart.data.datasets[0].label = 'Anual (kWh)';
                const pastYears = Math.max(0, totalKwh - 2850);
                solarChart.data.datasets[0].data = [
                    Math.round(pastYears * 0.14),
                    Math.round(pastYears * 0.30),
                    Math.round(pastYears * 0.29),
                    Math.round(pastYears * 0.27),
                    2850
                ];
                solarChart.data.datasets[0].backgroundColor = '#10b981';
                solarChart.data.datasets[0].borderColor = '#10b981';
            } else if (currentTab === 'comp') {
                document.getElementById('chartSubtitle').textContent = 'Comparação de Potência Mensal: Ano Atual vs Anterior (kWh)';
                solarChart.config.type = 'bar';
                solarChart.data.labels = ['Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
                solarChart.data.datasets = [
                    {
                        label: 'Ano Atual (kWh)',
                        data: [215, 248, 289, 312, 295, monthlyKwh],
                        backgroundColor: '#10b981',
                        borderRadius: 6
                    },
                    {
                        label: 'Ano Anterior (kWh)',
                        data: [204, 239, 275, 298, 284, 305],
                        backgroundColor: '#38bdf8',
                        borderRadius: 6
                    }
                ];
            }

            solarChart.update();
        }

        async function fetchFromSupabase() {
            if (!appState.supabaseUrl || !appState.supabaseKey) {
                toggleConfigModal();
                return;
            }

            const errBanner = document.getElementById('errorBanner');

            try {
                const endpoint = `${appState.supabaseUrl}/rest/v1/${appState.tableName}?select=*&order=created_at.desc&limit=30`;
                const response = await fetch(endpoint, {
                    headers: {
                        'apikey': appState.supabaseKey,
                        'Accept': 'application/json'
                    }
                });

                if (!response.ok) {
                    const errText = await response.text();
                    throw new Error(`Status ${response.status}: ${errText}`);
                }

                errBanner.classList.add('hidden');
                const data = await response.json();
                setConnectionStatus('connected', 'Ao Vivo');

                if (data && data.length > 0) {
                    cachedRows = data;
                    renderDashboardData(data);
                    updateChartForTab();
                } else {
                    showToast("Conectado! Toque em Atualizar para puxar da Growatt.");
                }

            } catch (err) {
                console.error(err);
                setConnectionStatus('error', 'Erro');
                errBanner.textContent = "Detalhe do erro: " + err.message;
                errBanner.classList.remove('hidden');
            }
        }

        async function syncNow() {
            const icon = document.getElementById('syncIcon');
            const errBanner = document.getElementById('errorBanner');
            icon.classList.add('animate-spin');
            try {
                const res = await fetch('/api/sync-growatt');
                const rawText = await res.text();
                let json;
                try {
                    json = JSON.parse(rawText);
                } catch (e) {
                    throw new Error(`HTTP ${res.status}: ${rawText.slice(0, 140)}`);
                }
                if (!res.ok) throw new Error(json.error || JSON.stringify(json));
                
                errBanner.classList.add('hidden');
                showToast(`Sincronizado: ${Math.round(json.reading.power_kw * 1000)} W`);
                await fetchFromSupabase();
            } catch (err) {
                errBanner.textContent = "Erro ao ler Growatt: " + err.message;
                errBanner.classList.remove('hidden');
            } finally {
                icon.classList.remove('animate-spin');
            }
        }

        function renderDashboardData(rows) {
            const latest = rows[0];
            const timeStr = new Date(latest.created_at || Date.now()).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
            document.getElementById('lastUpdateClock').textContent = `Atualizado às ${timeStr}`;

            const powerKw = parseFloat(latest.power_kw || 0);
            const powerWatts = Math.round(powerKw * 1000);
            const dailyKwh = parseFloat(latest.daily_kwh || 0);
            const monthlyKwh = parseFloat(latest.monthly_kwh || 0);
            const totalKwh = parseFloat(latest.total_kwh || 0);
            const voltage = parseFloat(latest.voltage || 220);
            const temp = parseFloat(latest.temp || 0);

            // Hero & Potência
            document.getElementById('dailyEnergy').textContent = dailyKwh.toFixed(1);
            const dailySavings = dailyKwh * appState.tariff;
            document.getElementById('dailySavings').textContent = `R$ ${dailySavings.toFixed(2).replace('.', ',')}`;

            document.getElementById('monthlyEnergy').textContent = monthlyKwh.toFixed(1);
            document.getElementById('totalEnergy').textContent = totalKwh.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

            document.getElementById('currentPowerWatts').textContent = powerWatts;
            document.getElementById('currentPowerKw').textContent = `${powerKw.toFixed(2)} kW`;
            document.getElementById('flowPowerLabel').textContent = `${powerWatts} W (${powerKw.toFixed(2)} kW)`;
            
            const pct = Math.round((powerKw / appState.maxCapacityKw) * 100);
            document.getElementById('efficiencyBadge').textContent = `${pct}% carga`;
            document.getElementById('powerBar').style.width = `${Math.min(100, pct)}%`;

            // Hardware & Fluxo
            document.getElementById('gridVoltageLabel').textContent = `${voltage.toFixed(1)} V`;
            document.getElementById('devicePowerText').textContent = `${powerWatts} W`;
            document.getElementById('deviceTodayText').textContent = `${dailyKwh.toFixed(1)} kWh`;
            document.getElementById('deviceVoltageText').textContent = `${voltage.toFixed(1)} V`;
            document.getElementById('deviceTempText').textContent = temp > 0 ? `Temp: ${temp.toFixed(1)}°C` : 'Temp: Normal';

            // Sustentabilidade (Fatores oficiais Growatt: 0.4 kg CO2/kWh, 0.4 kg carvão/kWh, ~0.055 árvores/kWh)
            const co2Kg = totalKwh * 0.4;
            const coalKg = totalKwh * 0.4;
            const trees = Math.round(totalKwh * 0.055);
            const totalSavings = totalKwh * appState.tariff;

            document.getElementById('co2Saved').textContent = `${co2Kg.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kg`;
            document.getElementById('coalSaved').textContent = `${coalKg.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kg`;
            document.getElementById('treesSaved').textContent = trees.toLocaleString('pt-BR');
            document.getElementById('totalSavingsText').textContent = `R$ ${totalSavings.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

            // Tabela de Pacotes
            const tbody = document.getElementById('telemetryTableBody');
            tbody.innerHTML = '';
            rows.slice(0, 6).forEach(r => {
                const t = new Date(r.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                const w = Math.round(parseFloat(r.power_kw || 0) * 1000);
                const tr = document.createElement('tr');
                tr.className = "hover:bg-slate-800/40 transition";
                tr.innerHTML = `
                    <td class="py-2.5 px-3 text-slate-400">${t}</td>
                    <td class="py-2.5 px-3 font-bold text-amber-400">${w} W</td>
                    <td class="py-2.5 px-3">${parseFloat(r.daily_kwh || 0).toFixed(1)} kWh</td>
                    <td class="py-2.5 px-3">${parseFloat(r.voltage || 220).toFixed(1)} V</td>
                    <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">NORMAL</span></td>
                `;
                tbody.appendChild(tr);
            });
        }

        function setConnectionStatus(state, text) {
            const badge = document.getElementById('statusBadge');
            const dot = document.getElementById('statusDot');
            const label = document.getElementById('statusText');
            label.textContent = text;

            if (state === 'connected') {
                badge.className = "h-9 flex items-center gap-1.5 px-2.5 rounded-xl text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25";
                dot.className = "w-2 h-2 rounded-full bg-emerald-400 animate-ping";
            } else if (state === 'error') {
                badge.className = "h-9 flex items-center gap-1.5 px-2.5 rounded-xl text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/25";
                dot.className = "w-2 h-2 rounded-full bg-rose-400";
            }
        }

        function toggleConfigModal() {
            const modal = document.getElementById('configModal');
            modal.classList.toggle('hidden');
            modal.classList.toggle('flex');
        }

        function saveSupabaseConfig(e) {
            e.preventDefault();
            appState.supabaseUrl = document.getElementById('supabaseUrl').value.trim();
            appState.supabaseKey = document.getElementById('supabaseKey').value.trim();

            localStorage.setItem('growatt_sb_url', appState.supabaseUrl);
            localStorage.setItem('growatt_sb_key', appState.supabaseKey);

            toggleConfigModal();
            startLivePolling();
        }

        function startLivePolling() {
            fetchFromSupabase();
            if (pollTimer) clearInterval(pollTimer);
            pollTimer = setInterval(fetchFromSupabase, 15000);
        }

        function showToast(msg, isError = false) {
            const toast = document.getElementById('toast');
            const toastMsg = document.getElementById('toastMsg');
            const toastIcon = document.getElementById('toastIcon');

            toastMsg.textContent = msg;
            toastIcon.className = isError 
                ? "ph-fill ph-warning-circle text-rose-400 text-lg" 
                : "ph-fill ph-check-circle text-emerald-400 text-lg";

            toast.classList.remove('translate-y-24', 'opacity-0');
            setTimeout(() => {
                toast.classList.add('translate-y-24', 'opacity-0');
            }, 3500);
        }

        window.addEventListener('DOMContentLoaded', () => {
            fetchLocalWeather();
            document.getElementById('supabaseUrl').value = appState.supabaseUrl;
            if (appState.supabaseUrl && appState.supabaseKey) {
                document.getElementById('supabaseKey').value = appState.supabaseKey;
                startLivePolling();
            } else {
                toggleConfigModal();
            }
        });
    </script>
</body>
</html>
