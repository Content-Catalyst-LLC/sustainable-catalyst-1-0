<?php
/**
 * Plugin Name: Sustainable Catalyst Platform
 * Description: Sustainable Catalyst 1.0 — an AI-assisted, Python-inspired, four-pillar sustainability decision-support prototype for WordPress.
 * Version: 0.1.1
 * Author: Content Catalyst LLC
 * Text Domain: sustainable-catalyst-platform
 */

if (!defined('ABSPATH')) {
    exit;
}

class Sustainable_Catalyst_Platform {
    const VERSION = '0.1.1';
    const OPTION_KEY = 'scp_platform_settings';
    const NONCE_ACTION = 'wp_rest';

    public function __construct() {
        add_action('init', [$this, 'register_assets']);
        add_shortcode('sustainable_catalyst_platform', [$this, 'render_platform_shortcode']);
        add_shortcode('sustainable_catalyst_platform_cta', [$this, 'render_platform_cta_shortcode']);
        add_action('admin_menu', [$this, 'register_admin_menu']);
        add_action('admin_init', [$this, 'maybe_save_settings']);
        add_action('rest_api_init', [$this, 'register_rest_routes']);
    }

    public static function activate() {
        $defaults = self::default_settings();
        $existing = get_option(self::OPTION_KEY, []);
        update_option(self::OPTION_KEY, wp_parse_args($existing, $defaults));

        $existing_page = get_page_by_path('platform');
        if (!$existing_page) {
            wp_insert_post([
                'post_title'   => 'Platform',
                'post_name'    => 'platform',
                'post_status'  => 'draft',
                'post_type'    => 'page',
                'post_content' => '[sustainable_catalyst_platform]',
            ]);
        }
    }

    public static function default_settings() {
        return [
            'openai_api_key' => '',
            'openai_model' => 'gpt-5.4-mini',
            'ai_enabled' => '0',
            'brand_title' => 'Sustainable Catalyst 1.0',
            'brand_subtitle' => 'AI-assisted sustainability decision support across environmental, social, economic, and governance pillars.',
            'methodology_note' => 'AI in the toolkit, never in control. Outputs are decision-support drafts, not legal, financial, engineering, or sustainability assurance advice.',
            'max_ai_requests_per_ip_hour' => '20',
        ];
    }

    private function settings() {
        return wp_parse_args(get_option(self::OPTION_KEY, []), self::default_settings());
    }

    public function register_assets() {
        $base = plugin_dir_url(__FILE__);
        wp_register_style(
            'scp-platform',
            $base . 'assets/css/scp-platform.css',
            [],
            self::VERSION
        );
        wp_register_script(
            'scp-platform',
            $base . 'assets/js/scp-platform.js',
            [],
            self::VERSION,
            true
        );
    }

    public function render_platform_shortcode($atts = []) {
        $settings = $this->settings();
        wp_enqueue_style('scp-platform');
        wp_enqueue_script('scp-platform');
        wp_localize_script('scp-platform', 'SCPPlatform', [
            'restUrl' => esc_url_raw(rest_url('scp/v1/generate-brief')),
            'nonce' => wp_create_nonce(self::NONCE_ACTION),
            'aiEnabled' => $settings['ai_enabled'] === '1' && !empty($settings['openai_api_key']),
            'brandTitle' => sanitize_text_field($settings['brand_title']),
            'methodologyNote' => sanitize_text_field($settings['methodology_note']),
        ]);

        ob_start();
        ?>
        <section class="scp-platform-shell" id="sustainable-catalyst-platform" data-scp-app>
            <div class="scp-hero">
                <div class="scp-kicker">Content Catalyst LLC · Open Knowledge Lab · Research Prototype v0.1</div>
                <h2><?php echo esc_html($settings['brand_title']); ?></h2>
                <p class="scp-hero-subtitle"><?php echo esc_html($settings['brand_subtitle']); ?></p>
                <div class="scp-hero-actions">
                    <a class="scp-button scp-button-primary" href="#scp-workbench">Open the Workbench</a>
                    <a class="scp-button scp-button-secondary" href="#scp-methodology">View Methodology</a>
                </div>
                <div class="scp-governance-note">
                    <?php echo esc_html($settings['methodology_note']); ?>
                </div>
            </div>

            <div class="scp-platform-grid">
                <article class="scp-card scp-card-feature">
                    <span class="scp-card-label">Four-pillar analysis</span>
                    <h3>Environmental · Social · Economic · Governance</h3>
                    <p>Frame sustainability decisions through interacting ecological, human, financial, and institutional systems.</p>
                </article>
                <article class="scp-card scp-card-feature">
                    <span class="scp-card-label">Mathematical engine</span>
                    <h3>Calculus · Linear Algebra · Probability · Statistics</h3>
                    <p>Use transparent calculators, scorecards, sensitivity analysis, and Monte Carlo-style scenario simulation.</p>
                </article>
                <article class="scp-card scp-card-feature">
                    <span class="scp-card-label">Decision output</span>
                    <h3>Model-backed sustainability brief</h3>
                    <p>Generate executive-ready analysis with assumptions, risk logic, SDG mapping, and next-step recommendations.</p>
                </article>
            </div>

            <div class="scp-workbench" id="scp-workbench">
                <div class="scp-tabs" role="tablist" aria-label="Sustainable Catalyst Platform Sections">
                    <button type="button" class="scp-tab is-active" data-scp-tab="intake">Decision Intake</button>
                    <button type="button" class="scp-tab" data-scp-tab="calculators">Calculators</button>
                    <button type="button" class="scp-tab" data-scp-tab="scenarios">Scenario Lab</button>
                    <button type="button" class="scp-tab" data-scp-tab="brief">Decision Brief</button>
                    <button type="button" class="scp-tab" data-scp-tab="audit">Audit Trail</button>
                    <button type="button" class="scp-tab" data-scp-tab="roadmap">Roadmap</button>
                </div>

                <div class="scp-tab-panel is-active" data-scp-panel="intake">
                    <div class="scp-panel-header">
                        <p class="scp-section-kicker">Step 1</p>
                        <h3>Define the sustainability decision</h3>
                        <p>Enter a corporate project, policy choice, supplier question, facility decision, or strategy issue. The prototype turns it into a structured four-pillar analysis.</p>
                    </div>

                    <div class="scp-form-grid">
                        <label>Project / decision name
                            <input type="text" id="scp-project-name" value="Fleet electrification decision" />
                        </label>
                        <label>Organization type
                            <input type="text" id="scp-org-type" value="Mid-sized logistics company" />
                        </label>
                        <label>Sector
                            <select id="scp-sector">
                                <option>Transportation and logistics</option>
                                <option>Manufacturing</option>
                                <option>Real estate and buildings</option>
                                <option>Food and agriculture</option>
                                <option>Energy and utilities</option>
                                <option>Retail and consumer goods</option>
                                <option>Higher education / nonprofit</option>
                                <option>Public sector / municipal</option>
                                <option>Other</option>
                            </select>
                        </label>
                        <label>Location
                            <input type="text" id="scp-location" value="United States / Midwest" />
                        </label>
                        <label>Time horizon
                            <select id="scp-horizon">
                                <option>1 year</option>
                                <option>3 years</option>
                                <option selected>5 years</option>
                                <option>10 years</option>
                                <option>20 years</option>
                            </select>
                        </label>
                        <label>Primary goal
                            <select id="scp-primary-goal">
                                <option>Reduce emissions</option>
                                <option>Lower operating costs</option>
                                <option>Improve resilience</option>
                                <option>Prepare for reporting / compliance</option>
                                <option>Improve social impact</option>
                                <option>Reduce supplier risk</option>
                                <option>Build sustainability strategy</option>
                            </select>
                        </label>
                    </div>

                    <label class="scp-wide-label">Decision question
                        <textarea id="scp-decision-question" rows="4">Should the company electrify part of its delivery fleet over the next five years while maintaining service reliability and controlling total cost of ownership?</textarea>
                    </label>
                    <label class="scp-wide-label">Known constraints, trade-offs, or data gaps
                        <textarea id="scp-constraints" rows="4">Upfront vehicle and charging infrastructure cost; electricity source uncertainty; driver training; route variability; maintenance capacity; possible grant funding; customer pressure for lower-carbon delivery.</textarea>
                    </label>

                    <div class="scp-actions-row">
                        <button type="button" class="scp-button scp-button-primary" data-scp-generate-local>Generate Local Analysis</button>
                        <button type="button" class="scp-button scp-button-secondary" data-scp-ai <?php disabled(!($settings['ai_enabled'] === '1' && !empty($settings['openai_api_key']))); ?>>Enhance with AI</button>
                        <button type="button" class="scp-button scp-button-light" data-scp-fill-demo>Reset Demo Inputs</button>
                    </div>
                    <?php if (!($settings['ai_enabled'] === '1' && !empty($settings['openai_api_key']))) : ?>
                        <p class="scp-muted scp-ai-disabled-note">AI enhancement is currently disabled. Local calculators and deterministic brief generation still work. Add an API key under <strong>Settings → Sustainable Catalyst Platform</strong> to enable AI output.</p>
                    <?php endif; ?>
                </div>

                <div class="scp-tab-panel" data-scp-panel="calculators">
                    <div class="scp-panel-header">
                        <p class="scp-section-kicker">Step 2</p>
                        <h3>Run model-backed sustainability calculators</h3>
                        <p>These are transparent prototype calculators. They are designed to support decision framing, not replace engineering, accounting, or assurance work.</p>
                    </div>

                    <div class="scp-calculator-layout">
                        <div class="scp-card scp-input-card">
                            <h4>Environmental calculator</h4>
                            <label>Baseline annual emissions (tCO₂e)
                                <input type="number" id="scp-baseline-emissions" value="1200" min="0" step="10" />
                            </label>
                            <label>Expected emissions reduction (%)
                                <input type="range" id="scp-reduction-rate" value="32" min="0" max="100" />
                                <span data-scp-range-value="scp-reduction-rate">32%</span>
                            </label>
                            <label>Adoption / implementation rate (%)
                                <input type="range" id="scp-adoption-rate" value="40" min="0" max="100" />
                                <span data-scp-range-value="scp-adoption-rate">40%</span>
                            </label>
                        </div>

                        <div class="scp-card scp-input-card">
                            <h4>Economic calculator</h4>
                            <label>Initial investment / capex ($)
                                <input type="number" id="scp-capex" value="850000" min="0" step="1000" />
                            </label>
                            <label>Annual savings or avoided cost ($)
                                <input type="number" id="scp-annual-savings" value="185000" min="0" step="1000" />
                            </label>
                            <label>Discount rate (%)
                                <input type="number" id="scp-discount-rate" value="7" min="0" max="40" step="0.1" />
                            </label>
                            <label>Model years
                                <input type="number" id="scp-model-years" value="5" min="1" max="30" step="1" />
                            </label>
                        </div>

                        <div class="scp-card scp-input-card">
                            <h4>Risk and uncertainty</h4>
                            <label>Annual savings uncertainty (+/-% range)
                                <input type="range" id="scp-savings-volatility" value="20" min="0" max="80" />
                                <span data-scp-range-value="scp-savings-volatility">20%</span>
                            </label>
                            <label>Capex overrun risk (+/-% range)
                                <input type="range" id="scp-capex-volatility" value="15" min="0" max="80" />
                                <span data-scp-range-value="scp-capex-volatility">15%</span>
                            </label>
                            <label>Implementation complexity
                                <select id="scp-complexity">
                                    <option>Low</option>
                                    <option selected>Medium</option>
                                    <option>High</option>
                                    <option>Very high</option>
                                </select>
                            </label>
                        </div>

                        <div class="scp-card scp-input-card">
                            <h4>Four-pillar weights</h4>
                            <label>Environmental weight
                                <input type="range" id="scp-weight-env" value="30" min="0" max="100" />
                                <span data-scp-range-value="scp-weight-env">30</span>
                            </label>
                            <label>Social weight
                                <input type="range" id="scp-weight-social" value="20" min="0" max="100" />
                                <span data-scp-range-value="scp-weight-social">20</span>
                            </label>
                            <label>Economic weight
                                <input type="range" id="scp-weight-economic" value="30" min="0" max="100" />
                                <span data-scp-range-value="scp-weight-economic">30</span>
                            </label>
                            <label>Governance weight
                                <input type="range" id="scp-weight-governance" value="20" min="0" max="100" />
                                <span data-scp-range-value="scp-weight-governance">20</span>
                            </label>
                        </div>
                    </div>

                    <div class="scp-actions-row">
                        <button type="button" class="scp-button scp-button-primary" data-scp-run-calculators>Run Calculators</button>
                    </div>
                </div>

                <div class="scp-tab-panel" data-scp-panel="scenarios">
                    <div class="scp-panel-header">
                        <p class="scp-section-kicker">Step 3</p>
                        <h3>Scenario lab</h3>
                        <p>Compare baseline, conservative, expected, and ambitious implementation assumptions. The chart updates after running the calculators.</p>
                    </div>
                    <div class="scp-results-grid">
                        <article class="scp-metric-card">
                            <span>Annual avoided emissions</span>
                            <strong data-scp-metric="annualAvoided">—</strong>
                            <small>tCO₂e/year</small>
                        </article>
                        <article class="scp-metric-card">
                            <span>NPV</span>
                            <strong data-scp-metric="npv">—</strong>
                            <small>discounted project value</small>
                        </article>
                        <article class="scp-metric-card">
                            <span>Simple payback</span>
                            <strong data-scp-metric="payback">—</strong>
                            <small>years</small>
                        </article>
                        <article class="scp-metric-card">
                            <span>Four-pillar score</span>
                            <strong data-scp-metric="weightedScore">—</strong>
                            <small>0–100 prototype score</small>
                        </article>
                    </div>
                    <div class="scp-chart-grid">
                        <div class="scp-card scp-chart-card">
                            <h4>Scenario comparison</h4>
                            <canvas id="scp-scenario-chart" width="900" height="360" aria-label="Scenario comparison chart"></canvas>
                        </div>
                        <div class="scp-card scp-chart-card">
                            <h4>Uncertainty simulation</h4>
                            <canvas id="scp-monte-carlo-chart" width="900" height="360" aria-label="Monte Carlo NPV distribution chart"></canvas>
                        </div>
                    </div>
                </div>

                <div class="scp-tab-panel" data-scp-panel="brief">
                    <div class="scp-panel-header">
                        <p class="scp-section-kicker">Step 4</p>
                        <h3>Model-backed sustainability brief</h3>
                        <p>This output is generated from your intake fields and calculator results. AI enhancement can add strategic narrative when enabled.</p>
                    </div>
                    <div class="scp-output-toolbar">
                        <button type="button" class="scp-button scp-button-primary" data-scp-generate-local>Regenerate Brief</button>
                        <button type="button" class="scp-button scp-button-secondary" data-scp-ai <?php disabled(!($settings['ai_enabled'] === '1' && !empty($settings['openai_api_key']))); ?>>Enhance with AI</button>
                        <button type="button" class="scp-button scp-button-light" data-scp-copy>Copy Brief</button>
                        <button type="button" class="scp-button scp-button-light" data-scp-download>Download Markdown</button>
                    </div>
                    <div class="scp-brief-output" id="scp-brief-output" aria-live="polite">
                        <p>Complete the intake and run the calculators to generate a sustainability decision brief.</p>
                    </div>
                </div>

                <div class="scp-tab-panel" data-scp-panel="audit">
                    <div class="scp-panel-header">
                        <p class="scp-section-kicker">Model discipline</p>
                        <h3>Assumptions, limits, and audit trail</h3>
                        <p>Respectable AI applications must separate user inputs, model assumptions, calculations, and interpretation.</p>
                    </div>
                    <div class="scp-audit-grid">
                        <article class="scp-card">
                            <h4>User-provided inputs</h4>
                            <ul id="scp-audit-inputs"></ul>
                        </article>
                        <article class="scp-card">
                            <h4>Model assumptions</h4>
                            <ul>
                                <li>Emissions calculator assumes baseline annual tCO₂e and reduction rate are reasonable approximations.</li>
                                <li>Economic model uses annual savings, capex, discount rate, and project years for simplified NPV.</li>
                                <li>Monte Carlo simulation uses bounded random variation around savings, capex, and reduction assumptions.</li>
                                <li>Four-pillar scoring is a decision-support heuristic, not an audited sustainability rating.</li>
                            </ul>
                        </article>
                        <article class="scp-card">
                            <h4>Human judgment requirements</h4>
                            <ul>
                                <li>Verify source data before making financial, legal, engineering, or sustainability assurance claims.</li>
                                <li>Assess distributional impacts with affected stakeholders, not only with internal scoring.</li>
                                <li>Review procurement, labor, environmental, and disclosure obligations with qualified professionals.</li>
                                <li>Use the brief as a structured starting point, not an automated decision.</li>
                            </ul>
                        </article>
                    </div>
                </div>

                <div class="scp-tab-panel" data-scp-panel="roadmap">
                    <div class="scp-panel-header">
                        <p class="scp-section-kicker">Build path</p>
                        <h3>Sustainable Catalyst 1.0 roadmap</h3>
                        <p>The public prototype can stay live while the platform grows into a master’s project, portfolio system, and corporate alpha.</p>
                    </div>
                    <ol class="scp-roadmap">
                        <li><strong>v0.1 — Public prototype:</strong> four-pillar brief generator, calculators, scenario lab, markdown export.</li>
                        <li><strong>v0.2 — Knowledge retrieval:</strong> connect Sustainable Catalyst articles, GitHub repositories, references, and methodology notes.</li>
                        <li><strong>v0.3 — Calculator registry:</strong> environmental, social, economic, governance, and cross-pillar modules with validation tests.</li>
                        <li><strong>v0.4 — Report engine:</strong> PDF export, executive summaries, decision memos, risk registers, and board-ready formats.</li>
                        <li><strong>v0.5 — Corporate alpha:</strong> saved projects, user accounts, richer sector templates, privacy controls, and audit logs.</li>
                        <li><strong>v1.0 — Decision-support platform:</strong> transparent AI, reproducible Python model engine, and four-pillar sustainable development analysis at scale.</li>
                    </ol>
                </div>
            </div>

            <section class="scp-methodology" id="scp-methodology">
                <p class="scp-section-kicker">Methodology</p>
                <h3>How the prototype thinks</h3>
                <div class="scp-methodology-grid">
                    <div>
                        <h4>1. Decision-first workflow</h4>
                        <p>The system begins with the decision, not the dashboard. It asks what is being evaluated, who is affected, what data exists, and what trade-offs matter.</p>
                    </div>
                    <div>
                        <h4>2. Four-pillar framework</h4>
                        <p>Every issue is organized across environmental, social, economic, and governance dimensions so sustainability is treated as an interacting system.</p>
                    </div>
                    <div>
                        <h4>3. Mathematical support</h4>
                        <p>Calculators use emissions logic, discounted cash flow, weighted scoring, sensitivity analysis, and uncertainty simulation to discipline the analysis.</p>
                    </div>
                    <div>
                        <h4>4. AI as translator</h4>
                        <p>AI helps frame and communicate the analysis, but the prototype preserves assumptions, limitations, and human review requirements.</p>
                    </div>
                </div>
            </section>
        </section>
        <?php
        return ob_get_clean();
    }

    public function render_platform_cta_shortcode($atts = []) {
        wp_enqueue_style('scp-platform');
        ob_start();
        ?>
        <section class="scp-home-cta">
            <div class="scp-home-cta-inner">
                <p class="scp-kicker">Sustainable Catalyst</p>
                <h2>Open knowledge library. Working sustainability platform.</h2>
                <p>Sustainable Catalyst combines a public research library with a growing AI-assisted platform for four-pillar sustainability decision analysis across environmental, social, economic, and governance dimensions.</p>
                <div class="scp-home-cta-grid">
                    <article>
                        <h3>Explore the Open Knowledge Library</h3>
                        <p>Read research maps, articles, code companions, and systems-oriented guides across sustainability, law, algorithms, mathematics, decision science, and knowledge architecture.</p>
                    </article>
                    <article>
                        <h3>Try Sustainable Catalyst 1.0</h3>
                        <p>Use the public research prototype to generate model-backed sustainability briefs with calculators, scenario logic, and transparent assumptions.</p>
                    </article>
                </div>
                <div class="scp-hero-actions">
                    <a class="scp-button scp-button-primary" href="/platform/">Open the Platform</a>
                    <a class="scp-button scp-button-secondary" href="/publications/">Browse Publications</a>
                </div>
            </div>
        </section>
        <?php
        return ob_get_clean();
    }

    public function register_admin_menu() {
        add_options_page(
            'Sustainable Catalyst Platform',
            'Sustainable Catalyst Platform',
            'manage_options',
            'scp-platform-settings',
            [$this, 'render_settings_page']
        );
    }

    public function maybe_save_settings() {
        if (!is_admin() || !current_user_can('manage_options')) {
            return;
        }
        if (!isset($_POST['scp_platform_settings_nonce'])) {
            return;
        }
        if (!wp_verify_nonce(sanitize_text_field(wp_unslash($_POST['scp_platform_settings_nonce'])), 'scp_save_settings')) {
            return;
        }

        $current = $this->settings();
        $api_key_raw = isset($_POST['openai_api_key']) ? trim(wp_unslash($_POST['openai_api_key'])) : '';
        $api_key = $api_key_raw === '********' ? $current['openai_api_key'] : sanitize_text_field($api_key_raw);

        $settings = [
            'openai_api_key' => $api_key,
            'openai_model' => isset($_POST['openai_model']) ? sanitize_text_field(wp_unslash($_POST['openai_model'])) : $current['openai_model'],
            'ai_enabled' => isset($_POST['ai_enabled']) ? '1' : '0',
            'brand_title' => isset($_POST['brand_title']) ? sanitize_text_field(wp_unslash($_POST['brand_title'])) : $current['brand_title'],
            'brand_subtitle' => isset($_POST['brand_subtitle']) ? sanitize_text_field(wp_unslash($_POST['brand_subtitle'])) : $current['brand_subtitle'],
            'methodology_note' => isset($_POST['methodology_note']) ? sanitize_text_field(wp_unslash($_POST['methodology_note'])) : $current['methodology_note'],
            'max_ai_requests_per_ip_hour' => isset($_POST['max_ai_requests_per_ip_hour']) ? max(1, intval($_POST['max_ai_requests_per_ip_hour'])) : 20,
        ];

        update_option(self::OPTION_KEY, $settings);
        add_action('admin_notices', function () {
            echo '<div class="notice notice-success is-dismissible"><p>Sustainable Catalyst Platform settings saved.</p></div>';
        });
    }

    public function render_settings_page() {
        if (!current_user_can('manage_options')) {
            return;
        }
        $settings = $this->settings();
        ?>
        <div class="wrap">
            <h1>Sustainable Catalyst Platform</h1>
            <p><strong>Shortcodes:</strong></p>
            <ul>
                <li><code>[sustainable_catalyst_platform]</code> — full platform workbench.</li>
                <li><code>[sustainable_catalyst_platform_cta]</code> — homepage CTA advertising the Platform and Open Knowledge Library.</li>
            </ul>
            <p>On activation, the plugin creates a draft page at <code>/platform/</code> if one does not already exist. Publish it and point your top navigation Platform item to that page.</p>
            <form method="post" action="">
                <?php wp_nonce_field('scp_save_settings', 'scp_platform_settings_nonce'); ?>
                <table class="form-table" role="presentation">
                    <tr>
                        <th scope="row"><label for="brand_title">Brand title</label></th>
                        <td><input name="brand_title" id="brand_title" type="text" class="regular-text" value="<?php echo esc_attr($settings['brand_title']); ?>" /></td>
                    </tr>
                    <tr>
                        <th scope="row"><label for="brand_subtitle">Brand subtitle</label></th>
                        <td><input name="brand_subtitle" id="brand_subtitle" type="text" class="large-text" value="<?php echo esc_attr($settings['brand_subtitle']); ?>" /></td>
                    </tr>
                    <tr>
                        <th scope="row"><label for="methodology_note">Governance note</label></th>
                        <td><input name="methodology_note" id="methodology_note" type="text" class="large-text" value="<?php echo esc_attr($settings['methodology_note']); ?>" /></td>
                    </tr>
                    <tr>
                        <th scope="row"><label for="ai_enabled">Enable AI enhancement</label></th>
                        <td><label><input name="ai_enabled" id="ai_enabled" type="checkbox" value="1" <?php checked($settings['ai_enabled'], '1'); ?> /> Allow the Platform to call the configured AI provider.</label></td>
                    </tr>
                    <tr>
                        <th scope="row"><label for="openai_api_key">OpenAI API key</label></th>
                        <td>
                            <input name="openai_api_key" id="openai_api_key" type="password" class="regular-text" value="<?php echo $settings['openai_api_key'] ? esc_attr('********') : ''; ?>" autocomplete="off" />
                            <p class="description">Stored in WordPress options. For production, restrict admin access and consider environment-variable storage.</p>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><label for="openai_model">OpenAI model</label></th>
                        <td>
                            <input name="openai_model" id="openai_model" type="text" class="regular-text" value="<?php echo esc_attr($settings['openai_model']); ?>" />
                            <p class="description">Use a current Responses API-compatible model available to your OpenAI account.</p>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><label for="max_ai_requests_per_ip_hour">AI requests per IP per hour</label></th>
                        <td><input name="max_ai_requests_per_ip_hour" id="max_ai_requests_per_ip_hour" type="number" min="1" max="500" value="<?php echo esc_attr($settings['max_ai_requests_per_ip_hour']); ?>" /></td>
                    </tr>
                </table>
                <?php submit_button('Save Platform Settings'); ?>
            </form>
        </div>
        <?php
    }

    public function register_rest_routes() {
        register_rest_route('scp/v1', '/generate-brief', [
            'methods' => 'POST',
            'callback' => [$this, 'rest_generate_brief'],
            'permission_callback' => '__return_true',
            'args' => [],
        ]);
    }

    public function rest_generate_brief(WP_REST_Request $request) {
        $nonce = $request->get_header('X-WP-Nonce');
        if (!wp_verify_nonce($nonce, self::NONCE_ACTION)) {
            return new WP_REST_Response(['error' => 'Security check failed. Refresh the page and try again.'], 403);
        }

        $settings = $this->settings();
        if ($settings['ai_enabled'] !== '1' || empty($settings['openai_api_key'])) {
            return new WP_REST_Response(['error' => 'AI enhancement is not enabled. Local analysis still works.'], 400);
        }

        $ip = isset($_SERVER['REMOTE_ADDR']) ? sanitize_text_field(wp_unslash($_SERVER['REMOTE_ADDR'])) : 'unknown';
        $rate_key = 'scp_ai_rate_' . md5($ip);
        $count = intval(get_transient($rate_key));
        $limit = max(1, intval($settings['max_ai_requests_per_ip_hour']));
        if ($count >= $limit) {
            return new WP_REST_Response(['error' => 'AI request limit reached. Try again later.'], 429);
        }
        set_transient($rate_key, $count + 1, HOUR_IN_SECONDS);

        $payload = $request->get_json_params();
        if (!is_array($payload)) {
            return new WP_REST_Response(['error' => 'Invalid request payload.'], 400);
        }

        $sanitized = $this->sanitize_payload($payload);
        $system = $this->ai_system_prompt();
        $user = $this->ai_user_prompt($sanitized);

        $body = [
            'model' => $settings['openai_model'],
            'input' => [
                [
                    'role' => 'system',
                    'content' => [
                        ['type' => 'input_text', 'text' => $system]
                    ],
                ],
                [
                    'role' => 'user',
                    'content' => [
                        ['type' => 'input_text', 'text' => $user]
                    ],
                ],
            ],
            'max_output_tokens' => 2200,
        ];

        $response = wp_remote_post('https://api.openai.com/v1/responses', [
            'timeout' => 60,
            'headers' => [
                'Content-Type' => 'application/json',
                'Authorization' => 'Bearer ' . $settings['openai_api_key'],
            ],
            'body' => wp_json_encode($body),
        ]);

        if (is_wp_error($response)) {
            return new WP_REST_Response(['error' => $response->get_error_message()], 500);
        }

        $code = wp_remote_retrieve_response_code($response);
        $raw = wp_remote_retrieve_body($response);
        $json = json_decode($raw, true);

        if ($code < 200 || $code >= 300) {
            $message = isset($json['error']['message']) ? $json['error']['message'] : 'AI provider request failed.';
            return new WP_REST_Response(['error' => $message, 'status' => $code], $code);
        }

        $text = $this->extract_response_text($json);
        if (!$text) {
            return new WP_REST_Response(['error' => 'AI response did not include readable text.'], 500);
        }

        return new WP_REST_Response([
            'brief' => wp_kses_post($text),
            'model' => sanitize_text_field($settings['openai_model']),
        ], 200);
    }

    private function sanitize_payload($payload) {
        $out = [];
        foreach ($payload as $key => $value) {
            $clean_key = sanitize_key($key);
            if (is_array($value)) {
                $out[$clean_key] = $this->sanitize_payload($value);
            } elseif (is_numeric($value)) {
                $out[$clean_key] = $value + 0;
            } else {
                $out[$clean_key] = sanitize_textarea_field((string) $value);
            }
        }
        return $out;
    }

    private function ai_system_prompt() {
        return "You are Sustainable Catalyst 1.0, an AI-assisted sustainability decision-support analyst for Content Catalyst LLC. Your task is to transform a corporate sustainability decision into a structured, evidence-conscious, model-backed decision brief. Use four pillars: Environmental, Social, Economic, and Governance / Institutional. Be serious, precise, transparent, and non-hype. Distinguish user inputs, model outputs, assumptions, risks, and human judgment requirements. Do not claim professional assurance, legal advice, engineering certification, or financial advice. Format the answer in clean Markdown with headings and concise bullet points.";
    }

    private function ai_user_prompt($payload) {
        return "Generate an enhanced Sustainable Catalyst decision brief from this JSON-like payload. Keep the output practical for corporate sustainability teams, but preserve academic seriousness. Include: executive summary, four-pillar analysis, calculator interpretation, risk matrix, SDG/ESG relevance, assumptions and limitations, recommended next steps, and human judgment required.\n\n" . wp_json_encode($payload, JSON_PRETTY_PRINT);
    }

    private function extract_response_text($json) {
        if (isset($json['output_text']) && is_string($json['output_text'])) {
            return $json['output_text'];
        }
        $parts = [];
        if (isset($json['output']) && is_array($json['output'])) {
            foreach ($json['output'] as $item) {
                if (!isset($item['content']) || !is_array($item['content'])) {
                    continue;
                }
                foreach ($item['content'] as $content) {
                    if (isset($content['text']) && is_string($content['text'])) {
                        $parts[] = $content['text'];
                    }
                }
            }
        }
        return trim(implode("\n", $parts));
    }
}

register_activation_hook(__FILE__, ['Sustainable_Catalyst_Platform', 'activate']);
new Sustainable_Catalyst_Platform();
