document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const navItems = document.querySelectorAll('.nav-item');
    const viewSections = document.querySelectorAll('.view-section');
    const pageTitle = document.getElementById('pageTitle');
    
    // State
    let rawData = [];
    let filteredData = [];
    let charts = {};

    // Chart Options
    Chart.defaults.color = '#8b9bb4';
    Chart.defaults.font.family = "'Outfit', sans-serif";
    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'bottom',
                labels: { padding: 20, usePointStyle: true, pointStyle: 'circle' }
            }
        }
    };

    // Initialize Application
    init();

    async function init() {
        setupNavigation();
        try {
            // Fetch data from output folder
            const response = await fetch('../output/processed_data.json');
            if (!response.ok) throw new Error('Data file not found');
            const data = await response.json();
            
            // Extract the records array from the JSON object
            const records = data.records || [];
            
            // Filter to only relevant records
            rawData = records.filter(d => String(d.is_relevant).toLowerCase() === 'true' || d.is_relevant === true);
            filteredData = [...rawData];
            
            updateOverviewMetrics();
            initCharts();
            populateTable(filteredData);
            setupFilters();
            generateInsights();
        } catch (error) {
            console.error('Error loading data:', error);
            document.getElementById('totalMentions').textContent = 'Error';
            document.getElementById('totalMentions').nextElementSibling.textContent = 'Please run the local web server to bypass CORS. (e.g. py -m http.server)';
        }
    }

    // Navigation Logic
    function setupNavigation() {
        navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const targetId = item.getAttribute('data-target');
                
                // Update active states
                navItems.forEach(nav => nav.classList.remove('active'));
                item.classList.add('active');
                
                viewSections.forEach(section => {
                    section.classList.remove('active');
                    if (section.id === targetId) {
                        section.classList.add('active');
                    }
                });

                // Update Header Title
                pageTitle.textContent = item.textContent.trim();
            });
        });
    }

    // Data Processing & Metrics
    function updateOverviewMetrics() {
        document.getElementById('totalMentions').textContent = rawData.length;
        
        const positiveCount = rawData.filter(d => d.sentiment === 'positive').length;
        const negativeCount = rawData.filter(d => d.sentiment === 'negative').length;
        
        document.getElementById('positiveMentions').textContent = positiveCount;
        document.getElementById('negativeMentions').textContent = negativeCount;
        
        // Sum Reach
        const totalReach = rawData.reduce((acc, curr) => acc + (parseInt(curr.reach) || 0), 0);
        document.getElementById('totalReach').textContent = formatNumber(totalReach);
    }

    function formatNumber(num) {
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return num.toString();
    }

    // Charts Initialization
    function initCharts() {
        // Sentiment Doughnut Chart
        const sentimentCounts = { positive: 0, neutral: 0, negative: 0 };
        rawData.forEach(d => {
            if(sentimentCounts[d.sentiment] !== undefined) sentimentCounts[d.sentiment]++;
        });

        const ctxSentiment = document.getElementById('sentimentChart').getContext('2d');
        charts.sentiment = new Chart(ctxSentiment, {
            type: 'doughnut',
            data: {
                labels: ['Positive', 'Neutral', 'Negative'],
                datasets: [{
                    data: [sentimentCounts.positive, sentimentCounts.neutral, sentimentCounts.negative],
                    backgroundColor: ['#4ade80', '#94a3b8', '#f87171'],
                    borderWidth: 0,
                    hoverOffset: 4
                }]
            },
            options: {
                ...chartOptions,
                cutout: '70%',
                layout: {
                    padding: 20
                },
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            padding: 20,
                            usePointStyle: true,
                            pointStyle: 'circle',
                            boxWidth: 10,
                            font: { size: 13 }
                        }
                    }
                }
            }
        });

        // Driver Bar Chart
        const driverCounts = {};
        rawData.forEach(d => {
            if(d.driver) {
                driverCounts[d.driver] = (driverCounts[d.driver] || 0) + 1;
            }
        });

        const ctxDriver = document.getElementById('driverChart').getContext('2d');
        charts.driver = new Chart(ctxDriver, {
            type: 'bar',
            data: {
                labels: Object.keys(driverCounts),
                datasets: [{
                    label: 'Mentions',
                    data: Object.values(driverCounts),
                    backgroundColor: ['#e3002f', '#5bc0be', '#a78bfa', '#fb923c'],
                    borderRadius: 6
                }]
            },
            options: {
                ...chartOptions,
                plugins: { legend: { display: false } },
                scales: {
                    y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' } },
                    x: {
                        grid: { display: false },
                        ticks: {
                            maxRotation: 45,
                            minRotation: 45,
                            autoSkip: false,
                            font: { size: 11 },
                            callback: function(value, index) {
                                const label = this.getLabelForValue(index);
                                // Wrap long labels into 2 lines max
                                if (label.length > 14) {
                                    const words = label.split(' ');
                                    const mid = Math.ceil(words.length / 2);
                                    return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
                                }
                                return label;
                            }
                        }
                    }
                }
            }
        });

        // Sub-Parameter Horizontal Bar Chart
        const subCounts = {};
        rawData.forEach(d => {
            if(d.sub_parameter) {
                subCounts[d.sub_parameter] = (subCounts[d.sub_parameter] || 0) + 1;
            }
        });
        
        // Sort for better visualization
        const sortedSubParams = Object.entries(subCounts).sort((a,b) => b[1] - a[1]);

        const ctxSub = document.getElementById('subParameterChart').getContext('2d');
        charts.sub = new Chart(ctxSub, {
            type: 'bar',
            data: {
                labels: sortedSubParams.map(item => item[0]),
                datasets: [{
                    label: 'Mentions',
                    data: sortedSubParams.map(item => item[1]),
                    backgroundColor: '#5bc0be',
                    borderRadius: 4
                }]
            },
            options: {
                ...chartOptions,
                indexAxis: 'y',
                plugins: { legend: { display: false } },
                scales: {
                    x: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' } },
                    y: { grid: { display: false } }
                }
            }
        });
    }

    // Content Explorer Logic
    function populateTable(data) {
        const tbody = document.getElementById('tableBody');
        tbody.innerHTML = '';
        
        data.forEach(row => {
            const tr = document.createElement('tr');
            
            const badgeClass = row.sentiment === 'positive' ? 'badge-positive' : 
                               row.sentiment === 'negative' ? 'badge-negative' : 'badge-neutral';
            
            tr.innerHTML = `
                <td>
                    <span class="td-source">${row.source || 'Unknown'}</span><br>
                    <small style="color:var(--text-muted)">${row.date || 'N/A'}</small>
                </td>
                <td>
                    <div class="td-title">
                        <a href="${row.url}" target="_blank" style="color:var(--text-main); text-decoration:none; font-weight:500;">
                            ${row.title && row.title.trim() !== '' ? row.title : (row.hit_sentence ? row.hit_sentence.substring(0, 80) + '...' : 'Mention')}
                        </a>
                    </div>
                    <span class="td-topic">Topic: ${row.key_topic || 'N/A'}</span>
                </td>
                <td>
                    <span class="td-driver">${row.driver || 'N/A'}</span>
                    <span class="td-subparam">${row.sub_parameter || 'N/A'}</span>
                </td>
                <td>
                    <span class="td-sentiment ${badgeClass}">${row.sentiment || 'N/A'}</span>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    function setupFilters() {
        const searchInput = document.getElementById('searchInput');
        const driverFilter = document.getElementById('driverFilter');
        const subParamFilter = document.getElementById('subParamFilter');
        const sentimentFilter = document.getElementById('sentimentFilter');

        // Populate sub-parameter dropdown dynamically from data
        const allSubParams = [...new Set(rawData.map(d => d.sub_parameter).filter(Boolean))].sort();
        allSubParams.forEach(sp => {
            const opt = document.createElement('option');
            opt.value = sp;
            opt.textContent = sp;
            subParamFilter.appendChild(opt);
        });

        function applyFilters() {
            const query = searchInput.value.toLowerCase();
            const driver = driverFilter.value;
            const subParam = subParamFilter.value;
            const sentiment = sentimentFilter.value;

            filteredData = rawData.filter(d => {
                const matchSearch = (d.title && d.title.toLowerCase().includes(query)) || 
                                    (d.hit_sentence && d.hit_sentence.toLowerCase().includes(query)) ||
                                    (d.key_topic && d.key_topic.toLowerCase().includes(query)) ||
                                    (d.source && d.source.toLowerCase().includes(query));
                const matchDriver = driver === 'all' || d.driver === driver;
                const matchSubParam = subParam === 'all' || d.sub_parameter === subParam;
                const matchSentiment = sentiment === 'all' || d.sentiment === sentiment;
                
                return matchSearch && matchDriver && matchSubParam && matchSentiment;
            });
            populateTable(filteredData);
        }

        searchInput.addEventListener('input', applyFilters);
        driverFilter.addEventListener('change', applyFilters);
        subParamFilter.addEventListener('change', applyFilters);
        sentimentFilter.addEventListener('change', applyFilters);
    }

    // Insights Generation
    function generateInsights() {
        // --- Sub-parameter level sentiment analysis (more granular than driver) ---
        const subSentimentMap = {};
        rawData.forEach(d => {
            if(!d.sub_parameter) return;
            if(!subSentimentMap[d.sub_parameter]) subSentimentMap[d.sub_parameter] = { pos: 0, neg: 0, total: 0, driver: d.driver };
            subSentimentMap[d.sub_parameter].total++;
            if(d.sentiment === 'positive') subSentimentMap[d.sub_parameter].pos++;
            if(d.sentiment === 'negative') subSentimentMap[d.sub_parameter].neg++;
        });

        // Driver-level for the headline
        const driverSentimentMap = {};
        rawData.forEach(d => {
            if(!d.driver) return;
            if(!driverSentimentMap[d.driver]) driverSentimentMap[d.driver] = { pos: 0, neg: 0, total: 0 };
            driverSentimentMap[d.driver].total++;
            if(d.sentiment === 'positive') driverSentimentMap[d.driver].pos++;
            if(d.sentiment === 'negative') driverSentimentMap[d.driver].neg++;
        });

        // Top POSITIVE driver: highest absolute count of positive mentions
        let topPosDriver = { name: 'N/A', count: -1, total: 0, pct: 0 };
        for(const [driver, stats] of Object.entries(driverSentimentMap)) {
            if(stats.pos > topPosDriver.count) {
                topPosDriver = { name: driver, count: stats.pos, total: stats.total, pct: Math.round((stats.pos / stats.total) * 100) };
            }
        }

        // Top NEGATIVE sub-parameter: highest negative count (not the same as positive driver's sub-params)
        let topNegSub = { name: 'N/A', count: -1, total: 0, driver: '', pct: 0 };
        for(const [sub, stats] of Object.entries(subSentimentMap)) {
            if(stats.neg > topNegSub.count) {
                topNegSub = { name: sub, count: stats.neg, total: stats.total, driver: stats.driver, pct: Math.round((stats.neg / stats.total) * 100) };
            }
        }

        // --- Positive Insight Card ---
        if (topPosDriver.name !== 'N/A') {
            // Find the top positive sub-parameter within this driver
            let bestSub = { name: '', pos: -1 };
            for(const [sub, stats] of Object.entries(subSentimentMap)) {
                if(stats.driver === topPosDriver.name && stats.pos > bestSub.pos) {
                    bestSub = { name: sub, pos: stats.pos };
                }
            }
            document.getElementById('topPositiveDriver').textContent = topPosDriver.name;
            document.getElementById('positiveInsightDetail').textContent = 
                `${topPosDriver.pct}% of ${topPosDriver.name} mentions are positive (${topPosDriver.count} out of ${topPosDriver.total}). ` +
                (bestSub.name ? `"${bestSub.name}" is the leading sub-pillar, ` : '') +
                `making this the strongest driver of the brand's reputation.`;
        } else {
            document.getElementById('topPositiveDriver').textContent = 'Insufficient Data';
            document.getElementById('positiveInsightDetail').textContent = 'Not enough data to form a definitive insight.';
        }

        // --- Negative Insight Card ---
        if (topNegSub.count > 0) {
            document.getElementById('topNegativeDriver').textContent = topNegSub.name;
            document.getElementById('negativeInsightDetail').textContent =
                `${topNegSub.pct}% of "${topNegSub.name}" mentions carry negative sentiment (${topNegSub.count} out of ${topNegSub.total}). ` +
                `This falls under the ${topNegSub.driver} driver and represents the primary risk area for reputation management.`;
        } else {
            document.getElementById('topNegativeDriver').textContent = 'No Major Concerns';
            document.getElementById('negativeInsightDetail').textContent = 'Overall negative sentiment is extremely low across all drivers — a strong indicator of brand health.';
        }

        // --- Top Discussion Themes: use Sub-Parameter groupings (pre-defined, not unique key_topics) ---
        const subCounts = {};
        rawData.forEach(d => {
            if(d.sub_parameter) {
                subCounts[d.sub_parameter] = (subCounts[d.sub_parameter] || 0) + 1;
            }
        });

        const sortedThemes = Object.entries(subCounts)
                                .sort((a,b) => b[1] - a[1])
                                .slice(0, 8);

        const themesContainer = document.getElementById('themesList');
        themesContainer.innerHTML = '';
        sortedThemes.forEach(theme => {
            const div = document.createElement('div');
            div.className = 'theme-tag';
            div.innerHTML = `${theme[0]} <span class="theme-count">${theme[1]}</span>`;
            themesContainer.appendChild(div);
        });
    }
});
