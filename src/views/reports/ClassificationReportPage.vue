<template>
  <PageShell
    title="数据分类分级综合报告"
    description="Word 格式 · 支持编辑 / 复制 / 下载 / 删除"
  >
    <template #header-actions>
      <el-button size="small" @click="goCenter">
        <el-icon style="margin-right: 4px"><ArrowLeft /></el-icon>返回报告中心
      </el-button>
    </template>

    <div class="cr-page">
    <!-- ================= 编辑视图 ================= -->
      <div class="cr-head">
        <div class="cr-head-left">
          <span class="cr-head-title">{{ form.title || '新建报告' }}</span>
          <span class="cr-head-no">{{ form.report_no || '未保存' }}</span>
        </div>
        <div class="cr-head-right">
          <el-button size="small" :loading="saving" @click="saveAll">
            <el-icon style="margin-right: 4px"><Select /></el-icon>保存
          </el-button>
          <el-button type="primary" size="small" :loading="generating" @click="generate">
            <el-icon style="margin-right: 4px"><Document /></el-icon>生成报告
          </el-button>
        </div>
      </div>

      <!-- 步骤条 -->
      <div class="stepper">
        <div
          v-for="(s, i) in STEPS"
          :key="s.key"
          class="stepper-item"
          :class="{ active: step === i, done: step > i }"
          @click="step = i"
        >
          <div class="stepper-dot">{{ i + 1 }}</div>
          <div class="stepper-text">
            <div class="stepper-title">{{ s.title }}</div>
            <div class="stepper-desc">{{ s.desc }}</div>
          </div>
        </div>
      </div>

      <!-- ============ 步骤1：基础信息 ============ -->
      <div v-show="step === 0" class="pane">
        <div class="card">
          <div class="card-hd">一、报告基本信息<span class="card-hd-sub">对应模板封面与第1章</span></div>
          <div class="card-bd">
            <el-form :model="form" label-width="130px" size="default">
              <div class="grid-2">
                <el-form-item label="报告标题">
                  <el-input v-model="form.title" placeholder="数据分类分级综合报告" />
                </el-form-item>
                <el-form-item label="报告编号">
                  <el-input v-model="form.report_no" disabled />
                </el-form-item>
                <el-form-item label="编制单位">
                  <el-input v-model="form.org_name" placeholder="编制单位全称" />
                </el-form-item>
                <el-form-item label="统一社会信用代码">
                  <el-input v-model="form.credit_code" placeholder="选填" />
                </el-form-item>
                <el-form-item label="单位地址">
                  <el-input v-model="form.org_address" placeholder="选填" />
                </el-form-item>
                <el-form-item label="单位性质">
                  <el-input v-model="form.org_type" placeholder="选填" />
                </el-form-item>
                <el-form-item label="所属行业">
                  <el-select v-model="form.industry" placeholder="请选择行业" style="width: 100%" @change="onIndustryChange">
                    <el-option v-for="i in INDUSTRY_OPTIONS" :key="i" :label="i" :value="i" />
                  </el-select>
                  <div class="field-hint">
                    选择行业后，「评估依据」自动带出该行业适用的专项标准与规范性文件
                  </div>
                </el-form-item>
                <el-form-item label="分类模板">
                  <el-select
                    v-model="form.template_id"
                    placeholder="不选＝全部模板"
                    clearable
                    style="width: 100%"
                    @change="onTemplateChange"
                  >
                    <el-option
                      v-for="t in templateOptions"
                      :key="t.id"
                      :label="t.name"
                      :value="t.id"
                    >
                      <span>{{ t.name }}</span>
                      <span class="opt-sub">{{ t.category_count }} 个分类目录 · {{ t.data_type_count }} 个数据类型</span>
                    </el-option>
                  </el-select>
                  <div class="field-hint">
                    分类模板决定报告表 2-3「分类目录」与表 2-4「数据类型」的统计口径；不选择即统计全部模板
                  </div>
                </el-form-item>
                <el-form-item label="版本号">
                  <el-input v-model="form.version" placeholder="V1.0" />
                </el-form-item>
                <el-form-item label="报告日期">
                  <el-input v-model="form.report_date" placeholder="2026年12月08日" />
                </el-form-item>
                <el-form-item label="机密等级">
                  <el-select v-model="form.confidentiality" style="width: 100%">
                    <el-option label="公开" value="公开" />
                    <el-option label="内部" value="内部" />
                    <el-option label="秘密" value="秘密" />
                    <el-option label="机密" value="机密" />
                  </el-select>
                </el-form-item>
                <el-form-item label="评估范围">
                  <el-select
                    v-model="scopeSelection"
                    multiple
                    collapse-tags
                    collapse-tags-tooltip
                    clearable
                    placeholder="不选＝全部数据资产"
                    style="width: 100%"
                    @change="onScopeChange"
                  >
                    <el-option-group v-if="scopeAssets.db.length" label="数据资产">
                      <el-option
                        v-for="a in scopeAssets.db"
                        :key="'db-' + a.id"
                        :label="a.name"
                        :value="'db:' + a.id"
                      >
                        <span>{{ a.name }}</span>
                        <span class="opt-sub">{{ a.asset_type }} · {{ a.business_dept || '未填写部门' }}</span>
                      </el-option>
                    </el-option-group>
                    <el-option-group v-if="scopeAssets.file.length" label="文件资产">
                      <el-option
                        v-for="a in scopeAssets.file"
                        :key="'file-' + a.id"
                        :label="a.name"
                        :value="'file:' + a.id"
                      >
                        <span>{{ a.name }}</span>
                        <span class="opt-sub">{{ a.total_files }} 个文件 · {{ a.total_blocks }} 个内容块</span>
                      </el-option>
                    </el-option-group>
                  </el-select>
                  <div class="field-hint">
                    不选择即纳入全部数据资产；选择后，报告内的资产统计、字段明细与敏感数据统计均按所选范围计算
                  </div>
                </el-form-item>
              </div>
              <el-form-item label="范围说明">
                <el-input v-model="form.scope_desc" type="textarea" :rows="2" placeholder="评估范围的具体说明" />
              </el-form-item>
            </el-form>
          </div>
        </div>

        <div class="card">
          <div class="card-hd">二、评估目的与依据<span class="card-hd-sub">第1章</span></div>
          <div class="card-bd">
            <el-form :model="form" label-width="130px" size="default">
              <el-form-item label="评估目的">
                <el-input v-model="form.purpose" type="textarea" :rows="4" placeholder="本次评估的目的" />
                <div class="field-hint">已按 GB/T 43697、GB/T 45577 等标准预置标准表述，可直接修改</div>
              </el-form-item>
              <el-form-item label="评估依据">
                <el-input v-model="form.basis" type="textarea" :rows="6" placeholder="法律法规与标准依据" @input="basisTouched = true" />
                <div class="field-hint">已按现行法律法规与国家标准预置清单，可增删调整</div>
              </el-form-item>
            </el-form>
          </div>
        </div>
      </div>

      <!-- ============ 步骤2：系统数据 ============ -->
      <div v-show="step === 1" class="pane">
        <div class="card">
          <div class="card-hd">三、系统数据（自动获取）<span class="card-hd-sub">来自分类分级模块，生成报告时实时取数</span></div>
          <div class="card-bd">
            <el-alert type="info" :closable="false" show-icon style="margin-bottom: 16px"
              title="以下数据由系统实时统计，无需人工填写；报告生成时会自动写入对应章节。" />

            <el-tabs v-model="sysTab">
              <el-tab-pane label="资产统计" name="assets">
                <el-table :data="assetRows" border size="small">
                  <el-table-column prop="label" label="统计指标" min-width="180" />
                  <el-table-column prop="value" label="数值" width="140" />
                </el-table>
              </el-tab-pane>
              <el-tab-pane label="分级体系" name="levels">
                <el-table :data="prefill.levels" border size="small">
                  <el-table-column label="等级" width="110">
                    <template #default="{ row }">{{ levelLabel(row.level_code) }}</template>
                  </el-table-column>
                  <el-table-column prop="level_name" label="级别名称" min-width="140" />
                  <el-table-column label="敏感" width="80">
                    <template #default="{ row }">{{ row.is_sensitive ? '是' : '否' }}</template>
                  </el-table-column>
                  <el-table-column prop="control_principle" label="管控原则" min-width="260" show-overflow-tooltip />
                </el-table>
              </el-tab-pane>
              <el-tab-pane label="分类目录" name="categories">
                <el-table :data="prefill.categories" border size="small" max-height="360">
                  <el-table-column prop="path" label="分类路径" min-width="260" show-overflow-tooltip />
                  <el-table-column prop="name" label="分类名称" min-width="140" />
                </el-table>
              </el-tab-pane>
              <el-tab-pane label="数据类型" name="dataTypes">
                <el-table :data="prefill.data_types" border size="small" max-height="360">
                  <el-table-column prop="name" label="数据类型名称" min-width="160" />
                  <el-table-column label="敏感" width="80">
                    <template #default="{ row }">{{ row.is_sensitive ? '是' : '否' }}</template>
                  </el-table-column>
                  <el-table-column label="建议脱敏" width="100">
                    <template #default="{ row }">{{ row.suggest_mask ? '是' : '否' }}</template>
                  </el-table-column>
                  <el-table-column label="建议加密" width="100">
                    <template #default="{ row }">{{ row.suggest_encrypt ? '是' : '否' }}</template>
                  </el-table-column>
                </el-table>
              </el-tab-pane>
            </el-tabs>
          </div>
        </div>
      </div>

      <!-- ============ 步骤3：人工填报 ============ -->
      <div v-show="step === 2" class="pane">
        <div class="card">
          <div class="card-hd">
            AI 智能分析
            <span class="card-hd-sub">基于系统分类分级数据自动撰写，生成后可自行修改</span>
            <el-button
              type="primary"
              plain
              size="small"
              class="ai-btn"
              :loading="aiLoading"
              @click="generateAiDraft"
            >
              <el-icon style="margin-right: 4px"><MagicStick /></el-icon>
              {{ aiFilledFields.length ? '重新生成 AI 内容' : '生成 AI 内容' }}
            </el-button>
          </div>
          <div class="card-bd">
            <el-alert type="info" :closable="false" show-icon style="margin-bottom: 0"
              title="AI 依据当前评估范围内的系统数据自动撰写下列内容，属于辅助草稿，请结合本单位实际情况复核修改后再生成报告。" />
          </div>
        </div>

        <div class="card">
          <div class="card-hd">四、结论与发现<span class="card-hd-sub">第1章 / 第6章</span></div>
          <div class="card-bd">
            <el-form :model="form" label-width="130px" size="default">
              <el-form-item label="核心发现">
                <template #label>
                  <span>核心发现</span>
                  <el-tag v-if="aiFilledFields.includes('findings')" size="small" type="warning" effect="plain" class="ai-tag">AI 生成</el-tag>
                </template>
                <el-input v-model="form.findings" type="textarea" :rows="3" placeholder="本次评估发现的主要问题与亮点" />
              </el-form-item>
              <el-form-item label="合规风险提示">
                <template #label>
                  <span>合规风险提示</span>
                  <el-tag v-if="aiFilledFields.includes('risks')" size="small" type="warning" effect="plain" class="ai-tag">AI 生成</el-tag>
                </template>
                <el-input v-model="form.risks" type="textarea" :rows="3" placeholder="存在的合规风险" />
              </el-form-item>
              <el-form-item label="改进建议">
                <template #label>
                  <span>改进建议</span>
                  <el-tag v-if="aiFilledFields.includes('suggestions')" size="small" type="warning" effect="plain" class="ai-tag">AI 生成</el-tag>
                </template>
                <el-input v-model="form.suggestions" type="textarea" :rows="3" placeholder="改进建议" />
              </el-form-item>
              <el-form-item label="总体结论">
                <template #label>
                  <span>总体结论</span>
                  <el-tag v-if="aiFilledFields.includes('conclusion')" size="small" type="warning" effect="plain" class="ai-tag">AI 生成</el-tag>
                </template>
                <el-input v-model="form.conclusion" type="textarea" :rows="3" placeholder="总体结论" />
              </el-form-item>
              <el-form-item label="后续工作">
                <template #label>
                  <span>后续工作</span>
                  <el-tag v-if="aiFilledFields.includes('work_plan')" size="small" type="warning" effect="plain" class="ai-tag">AI 生成</el-tag>
                </template>
                <el-input v-model="form.work_plan" type="textarea" :rows="2" placeholder="后续工作安排说明" />
              </el-form-item>
            </el-form>
          </div>
        </div>

        <div class="card">
          <div class="card-hd">五、数据处理活动与保护措施<span class="card-hd-sub">第4章</span></div>
          <div class="card-bd">
            <el-form :model="form" label-width="140px" size="default">
              <el-form-item label="数据处理活动">
                <template #label>
                  <span>数据处理活动</span>
                  <el-tag v-if="aiFilledFields.includes('processing_info')" size="small" type="warning" effect="plain" class="ai-tag">AI 生成</el-tag>
                </template>
                <el-input v-model="form.processing_info" type="textarea" :rows="3" placeholder="数据收集、存储、使用、加工、传输、提供、公开、删除等情况" />
              </el-form-item>
              <el-form-item label="保护措施">
                <template #label>
                  <span>保护措施</span>
                  <el-tag v-if="aiFilledFields.includes('measure_info')" size="small" type="warning" effect="plain" class="ai-tag">AI 生成</el-tag>
                </template>
                <el-input v-model="form.measure_info" type="textarea" :rows="3" placeholder="已开展的安全管理措施与技术防护措施" />
              </el-form-item>
            </el-form>
          </div>
        </div>

        <div class="card">
          <div class="card-hd">六、个人信息保护情况<span class="card-hd-sub">第4章 · 个人信息合规核查</span></div>
          <div class="card-bd">
            <el-form :model="form" label-width="140px" size="default">
              <el-form-item label="处理范围">
                <el-input v-model="form.pi_scope" placeholder="涉及个人信息处理的业务、系统与数据范围" />
              </el-form-item>
              <el-form-item label="处理活动说明">
                <template #label>
                  <span>处理活动说明</span>
                  <el-tag v-if="aiFilledFields.includes('pi_info')" size="small" type="warning" effect="plain" class="ai-tag">AI 生成</el-tag>
                </template>
                <el-input v-model="form.pi_info" type="textarea" :rows="3" placeholder="个人信息的收集、存储、使用、加工、传输、提供、公开、删除等活动说明" />
              </el-form-item>
              <el-form-item label="合规核查结论">
                <template #label>
                  <span>合规核查结论</span>
                  <el-tag v-if="aiFilledFields.includes('pi_compliance')" size="small" type="warning" effect="plain" class="ai-tag">AI 生成</el-tag>
                </template>
                <el-input v-model="form.pi_compliance" type="textarea" :rows="3" placeholder="告知同意、最小必要、单独同意、影响评估、权利响应等核查结论" />
              </el-form-item>
              <el-form-item label="逐项核查">
                <el-table :data="piCheckRows" border size="small">
                  <el-table-column prop="item" label="核查项" min-width="170" />
                  <el-table-column prop="basis" label="核查依据" min-width="210" show-overflow-tooltip />
                  <el-table-column label="核查结论" width="130">
                    <template #default="{ row }">
                      <el-select v-model="row.conclusion" size="small" style="width: 100%">
                        <el-option v-for="c in PI_CONCLUSIONS" :key="c" :label="c" :value="c" />
                      </el-select>
                    </template>
                  </el-table-column>
                  <el-table-column label="说明" min-width="200">
                    <template #default="{ row }">
                      <el-input v-model="row.note" size="small" placeholder="核查说明" />
                    </template>
                  </el-table-column>
                </el-table>
              </el-form-item>
            </el-form>
          </div>
        </div>

        <div class="card">
          <div class="card-hd">七、不足项与整改跟踪<span class="card-hd-sub">第5章 · 表5-5</span></div>
          <div class="card-bd">
            <el-table :data="issueRows" border size="small">
              <el-table-column label="问题描述" min-width="200">
                <template #default="{ row }">
                  <el-input v-model="row.issue_desc" size="small" placeholder="问题描述" />
                </template>
              </el-table-column>
              <el-table-column label="风险等级" width="120">
                <template #default="{ row }">
                  <el-select v-model="row.issue_level" size="small">
                    <el-option label="高" value="高" />
                    <el-option label="中" value="中" />
                    <el-option label="低" value="低" />
                  </el-select>
                </template>
              </el-table-column>
              <el-table-column label="依据条款" width="130">
                <template #default="{ row }">
                  <el-input v-model="row.issue_basis" size="small" placeholder="依据条款" />
                </template>
              </el-table-column>
              <el-table-column label="整改措施" min-width="200">
                <template #default="{ row }">
                  <el-input v-model="row.issue_action" size="small" placeholder="整改措施" />
                </template>
              </el-table-column>
              <el-table-column label="责任人" width="110">
                <template #default="{ row }">
                  <el-input v-model="row.issue_owner" size="small" placeholder="责任人" />
                </template>
              </el-table-column>
              <el-table-column label="完成期限" width="120">
                <template #default="{ row }">
                  <el-input v-model="row.issue_due" size="small" placeholder="2026-12-31" />
                </template>
              </el-table-column>
              <el-table-column label="验证方式" min-width="150">
                <template #default="{ row }">
                  <el-input v-model="row.issue_verify" size="small" placeholder="验证方式" />
                </template>
              </el-table-column>
              <el-table-column width="60" align="center">
                <template #default="{ $index }">
                  <el-button type="danger" link size="small" @click="removeIssue($index)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
            <el-button size="small" style="margin-top: 10px" @click="addIssue">
              <el-icon style="margin-right: 4px"><Plus /></el-icon>添加问题项
            </el-button>
          </div>
        </div>
      </div>

      <!-- ============ 步骤4：汇总与报告 ============ -->
      <div v-show="step === 3" class="pane">
        <div class="card">
          <div class="card-hd">生成报告<span class="card-hd-sub">完整性检查</span></div>
          <div class="card-bd">
            <div class="check-state" :class="missingItems.length ? 'bad' : 'ok'">
              <el-icon v-if="!missingItems.length" :size="18"><CircleCheckFilled /></el-icon>
              <el-icon v-else :size="18"><CircleCloseFilled /></el-icon>
              <span v-if="!missingItems.length">报告信息已填写完整，报告内容将完整呈现</span>
              <span v-else>还有 {{ missingItems.length }} 处待补充（点击标签可定位），仍可生成报告，未填写的内容将留空</span>
            </div>
            <div v-if="missingItems.length" class="missing-tags">
              <el-tag
                v-for="(m, i) in missingItems"
                :key="i"
                size="small"
                type="danger"
                effect="light"
                class="missing-tag"
              >{{ m.label }}</el-tag>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-hd">报告信息<span class="card-hd-sub">第1章 / 第6章</span></div>
          <div class="card-bd">
            <el-descriptions :column="2" border size="small">
              <el-descriptions-item label="报告编号">{{ form.report_no || '—' }}</el-descriptions-item>
              <el-descriptions-item label="报告标题">{{ form.title || '—' }}</el-descriptions-item>
              <el-descriptions-item label="编制单位">{{ form.org_name || '—' }}</el-descriptions-item>
              <el-descriptions-item label="评估范围">{{ form.scope || '—' }}</el-descriptions-item>
              <el-descriptions-item label="报告日期">{{ form.report_date || '—' }}</el-descriptions-item>
              <el-descriptions-item label="机密等级">{{ form.confidentiality || '—' }}</el-descriptions-item>
              <el-descriptions-item label="数据资产">{{ prefill.assets.total_assets || 0 }} 个</el-descriptions-item>
              <el-descriptions-item label="数据字段">{{ prefill.assets.total_columns || 0 }} 个</el-descriptions-item>
              <el-descriptions-item label="敏感字段">{{ prefill.assets.sensitive_column_count || 0 }} 个</el-descriptions-item>
              <el-descriptions-item label="已分类字段">{{ prefill.assets.classified_count || 0 }} 个</el-descriptions-item>
            </el-descriptions>
            <el-form label-width="120px" style="margin-top: 14px">
              <el-form-item label="文件内容脱敏" class="nowrap-label">
                <el-switch v-model="maskFileContent" />
                <span class="tip">文件资产的摘要内容是否脱敏展示</span>
              </el-form-item>
            </el-form>
            <!-- 生成选项：是否在 Word 中写入附录C 完整明细表（默认不写） -->
            <div class="gen-option">
              <el-checkbox v-model="includeDetailAppendix">
                在 Word 中包含附录 C 完整明细表
              </el-checkbox>
              <div class="field-hint">
                默认不勾选：附录 C 不写入 10 万行以上的字段明细，生成快、文件小；
                勾选后会写入全部明细（数据量大时耗时明显变长、文件体积成倍增加）。
                两种情况的正文统计口径（资产数、字段数、敏感占比等）完全一致。
              </div>
            </div>
            <!-- 生成进度：生成中展示进度条与当前步骤；生成中禁止再次生成 -->
            <div v-if="genStatus.status === 'generating'" class="gen-progress">
              <el-progress
                :percentage="genStatus.progress || 0"
                :stroke-width="10"
                striped
                striped-flow
                :duration="18"
              />
              <div class="gen-progress-step">
                <el-icon class="gen-progress-icon"><Loading /></el-icon>
                {{ genStatus.current_step || '正在生成报告…' }}
                <span class="gen-progress-tip">（生成中不可重复生成，完成后可修改内容再重新生成）</span>
              </div>
            </div>
            <div class="gen-row">
              <el-button
                type="primary"
                :loading="generating || genStatus.status === 'generating'"
                :disabled="genStatus.status === 'generating'"
                @click="generate"
              >
                <el-icon style="margin-right: 4px"><Document /></el-icon>
                {{ genStatus.status === 'generating' ? '生成中…' : '生成 Word 报告' }}
              </el-button>
              <!-- 生成中可主动停止：卡住时不必干等，停止后可重新生成 -->
              <el-button
                v-if="genStatus.status === 'generating'"
                type="warning"
                plain
                :loading="cancelling"
                @click="stopGeneration"
              >
                <el-icon style="margin-right: 4px"><VideoPause /></el-icon>停止生成
              </el-button>
              <el-button
                v-if="lastReportId && reportReady && !contentStale"
                type="success"
                plain
                @click="downloadGenerated"
              >
                <el-icon style="margin-right: 4px"><Download /></el-icon>下载报告
              </el-button>
              <el-alert
                v-if="contentStale"
                type="warning"
                :closable="false"
                show-icon
                title="内容已修改，请重新生成报告后再下载"
                class="stale-alert"
              />
              <el-alert
                v-if="genStatus.status === 'failed'"
                type="error"
                :closable="false"
                show-icon
                :title="genStatus.error_message || '报告生成失败，请重新生成'"
                class="stale-alert"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </PageShell>
</template>

<script setup lang="ts">
import { levelLabel } from '@/composables/useLevels'
import { ref, reactive, computed, onMounted, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Plus, Document, Select, ArrowLeft, CircleCheckFilled, CircleCloseFilled, MagicStick, Download,
  Loading, VideoPause,
} from '@element-plus/icons-vue'
import PageShell from '@/components/common/PageShell.vue'
import { downloadReport as downloadTaskReport, previewReport } from '@/api/reports'
import {
  createClassificationReport, getClassificationReport, updateClassificationReport,
  getClassificationReportMissing, generateClassificationReport, getClassificationPrefill,
  getClassificationScopeAssets, getClassificationStandards, getClassificationAiDraft,
  getClassificationIndustryBasis, getClassificationGenerationStatus,
  cancelClassificationGeneration,
  type MissingItem,
} from '@/api/classificationReport'
import { getTemplates } from '@/api/classification'
const route = useRoute()
const router = useRouter()

const STEPS = [
  { key: 'basic', title: '基本信息', desc: '封面与第1章' },
  { key: 'system', title: '系统数据', desc: '自动获取' },
  { key: 'manual', title: '人工填报', desc: '第4~6章' },
  { key: 'report', title: '汇总与报告', desc: '完整性检查' },
]

const step = ref(0)
const saving = ref(false)
const generating = ref(false)
/** 停止生成中 */
const cancelling = ref(false)
/** 报告生成状态（进度条 / 生成中禁用） */
const genStatus = reactive<{
  status: string; progress: number; current_step: string;
  report_id: number | null; report_no: string | null;
  file_size: number | null; error_message: string | null;
  need_regenerate: boolean; updated_at: string | null;
}>({
  status: 'none', progress: 0, current_step: '', report_id: null,
  report_no: null, file_size: null, error_message: null,
  need_regenerate: false, updated_at: null,
})
const missingItems = ref<MissingItem[]>([])
const sysTab = ref('assets')
const maskFileContent = ref(true)
/** 是否在 Word 中写入附录C 完整明细表（默认不写：10w+ 行明细会显著拖慢生成） */
const includeDetailAppendix = ref(false)
const aiLoading = ref(false)
const aiFilledFields = ref<string[]>([])
/** 最近一次生成的报告（task_report.id），用于页面内下载 */
const lastReportId = ref<number | null>(null)
/** 生成完成后可下载 */
const reportReady = ref(false)
/** 生成后是否又修改过内容（需重新生成） */
const contentStale = ref(false)
/** AI 自动生成是否已触发过（避免重复调用） */
const aiAutoTriggered = ref(false)
/** 评估范围可选资产 */
const scopeAssets = reactive<{ db: any[]; file: any[] }>({ db: [], file: [] })
/** 评估范围选择（值为 'db:<id>' / 'file:<id>'，空＝全部资产） */
const scopeSelection = ref<string[]>([])
/** 可选分类模板（来自 /classification/templates） */
const templateOptions = ref<any[]>([])
/** 行业选项（与后端 INDUSTRY_OPTIONS 保持一致） */
const INDUSTRY_OPTIONS = ['通用', '金融', '教育', '医疗', '政务', '能源', '电信']

/** 评估范围参数（供接口调用） */
const scopeParams = computed(() => {
  const db: number[] = []
  const file: number[] = []
  scopeSelection.value.forEach(v => {
    const [kind, id] = String(v).split(':')
    if (kind === 'db') db.push(Number(id))
    else if (kind === 'file') file.push(Number(id))
  })
  return {
    db_asset_ids: db.join(','),
    file_asset_ids: file.join(','),
    template_id: form.template_id || undefined,
  }
})

/** 评估范围对应的 asset_scope（落库） */
const assetScopeValue = computed(() => {
  const db: number[] = []
  const file: number[] = []
  scopeSelection.value.forEach(v => {
    const [kind, id] = String(v).split(':')
    if (kind === 'db') db.push(Number(id))
    else if (kind === 'file') file.push(Number(id))
  })
  return { db, file }
})

const prefill = reactive<any>({ assets: {}, file_assets: {}, task_stats: {}, levels: [], categories: [], data_types: [], template_count: 0, level_count: 0, category_count: 0, masking_rules: [], encryption_types: [], level_stats: {} })

const form = reactive<any>({
  id: null, report_no: '', title: '', status: 'draft',
  org_name: '', credit_code: '', org_address: '', org_type: '', industry: '',
  scope: '全部数据资产', scope_desc: '', asset_scope: { db: [], file: [] },
  template_id: null,
  report_date: '', confidentiality: '内部', version: 'V1.0',
  purpose: '', basis: '', findings: '', risks: '', suggestions: '',
  processing_info: '', measure_info: '', pi_info: '', pi_compliance: '', pi_scope: '',
  conclusion: '', work_plan: '', chapter_data: null, task_ids: [],
})

const issueRows = ref<any[]>([])

/** 个人信息保护逐项核查（对应报告表 4-x） */
const PI_CONCLUSIONS = ['符合', '不符合', '部分符合', '不适用', '待核查']
const PI_CHECK_ITEMS = [
  { no: 1, item: '是否取得个人同意', basis: '《个人信息保护法》第十三条、第十四条' },
  { no: 2, item: '是否遵循最小必要', basis: '《个人信息保护法》第六条' },
  { no: 3, item: '是否开展个人信息保护影响评估', basis: '《个人信息保护法》第五十五条' },
  { no: 4, item: '是否取得单独同意', basis: '《个人信息保护法》第二十九条' },
  { no: 5, item: '是否制定专门处理规则', basis: '《个人信息保护法》第二十条' },
  { no: 6, item: '是否保存处理记录', basis: '《个人信息保护法》第五十五条' },
  { no: 7, item: '是否开展出境安全评估', basis: '《数据出境安全评估办法》' },
]
const piCheckRows = ref<any[]>(PI_CHECK_ITEMS.map(i => ({ ...i, conclusion: '待核查', note: '' })))

const assetRows = computed(() => {
  const a = prefill.assets || {}
  const f = prefill.file_assets || {}
  return [
    { label: '数据资产总数（个）', value: a.total_assets || 0 },
    { label: '数据表总数（个）', value: a.total_tables || 0 },
    { label: '数据字段总数（个）', value: a.total_columns || 0 },
    { label: '已分类字段数（个）', value: a.classified_count || 0 },
    { label: '敏感字段数（个）', value: a.sensitive_column_count || 0 },
    { label: '敏感表数（个）', value: a.sensitive_table_count || 0 },
    { label: '文件资产数（个）', value: f.total_file_assets || 0 },
    { label: '文件内容块数（个）', value: f.total_blocks || 0 },
    { label: '分类模板数（个）', value: prefill.template_count || 0 },
    { label: '分类目录数（个）', value: prefill.category_count || 0 },
    { label: '数据类型数（种）', value: (prefill.data_types || []).length },
  ]
})

function formatTime(v?: string) {
  if (!v) return '—'
  return v.replace('T', ' ').slice(0, 19)
}


async function fetchPrefill() {
  try {
    const d = await getClassificationPrefill(scopeParams.value)
    Object.assign(prefill, d || {})
  } catch { /* 预填失败不阻断编辑 */ }
}

/** 载入评估范围可选资产 */
async function fetchScopeAssets() {
  try {
    const d = await getClassificationScopeAssets()
    scopeAssets.db = d?.db || []
    scopeAssets.file = d?.file || []
  } catch { /* 资产列表加载失败不阻断编辑 */ }
}

/** 评估范围变化：更新 scope 文本并按新口径刷新统计数据 */
async function onScopeChange() {
  const names: string[] = []
  scopeSelection.value.forEach(v => {
    const [kind, id] = String(v).split(':')
    const list = kind === 'db' ? scopeAssets.db : scopeAssets.file
    const hit = list.find((a: any) => String(a.id) === String(id))
    if (hit) names.push(hit.name)
  })
  form.scope = names.length ? names.join('、') : '全部数据资产'
  form.asset_scope = assetScopeValue.value
  await fetchPrefill()
}

/** 载入可选分类模板 */
async function fetchTemplates() {
  try {
    const d: any = await getTemplates({ page: 1, page_size: 100 })
    const items = (d as any)?.items || (d as any)?.data?.items || []
    templateOptions.value = items.filter((t: any) => t.is_active !== 0)
  } catch { /* 模板列表加载失败不阻断编辑 */ }
}

/** 分类模板变化：按新口径刷新系统数据统计 */
async function onTemplateChange() {
  await fetchPrefill()
}

/** 行业变化：按行业带出评估依据（用户已自行修改过的依据不覆盖） */
async function onIndustryChange(val: string) {
  if (basisTouched.value) return
  try {
    const d = await getClassificationIndustryBasis(val)
    if (d?.basis) form.basis = d.basis
  } catch { /* 依据获取失败不阻断编辑 */ }
}

/** 依据是否被用户手动编辑过（手动改过则不再跟随行业自动刷新） */
const basisTouched = ref(false)

/** AI 生成人工填报内容草稿 */
async function generateAiDraft() {
  aiLoading.value = true
  try {
    const fields = await getClassificationAiDraft({
      ...scopeParams.value,
      scope: form.scope,
    })
    const keys = Object.keys(fields || {})
    if (!keys.length) {
      ElMessage.warning('AI 未返回内容，请稍后重试')
      return
    }
    keys.forEach(k => {
      if (k in form) (form as any)[k] = fields[k]
    })
    // 个人信息逐项核查结果
    if (Array.isArray(fields.pi_check)) {
      fields.pi_check.forEach((c: any) => {
        const row = piCheckRows.value.find(r => Number(r.no) === Number(c.no))
        if (row) {
          row.conclusion = c.conclusion || '待核查'
          row.note = c.note || ''
        }
      })
    }
    aiFilledFields.value = keys.filter(k => k !== 'pi_check')
    ElMessage.success('AI 内容已生成，请复核后修改')
  } catch (e: any) {
    ElMessage.error(e?.message || 'AI 生成失败')
  } finally {
    aiLoading.value = false
  }
}

// ===== 编辑 =====
function resetForm() {
  Object.keys(form).forEach(k => { delete (form as any)[k] })
  Object.assign(form, {
    id: null, report_no: '', title: '数据分类分级综合报告', status: 'draft',
    org_name: '', credit_code: '', org_address: '', org_type: '', industry: '',
    scope: '全部数据资产', scope_desc: '', asset_scope: { db: [], file: [] },
    template_id: null,
    report_date: '', confidentiality: '内部', version: 'V1.0',
    purpose: '', basis: '', findings: '', risks: '', suggestions: '',
    processing_info: '', measure_info: '', pi_info: '', pi_compliance: '', pi_scope: '',
    conclusion: '', work_plan: '', chapter_data: null, task_ids: [],
  })
  issueRows.value = []
  missingItems.value = []
  aiFilledFields.value = []
  piCheckRows.value = PI_CHECK_ITEMS.map(i => ({ ...i, conclusion: '待核查', note: '' }))
  scopeSelection.value = []
  aiAutoTriggered.value = false
  lastReportId.value = null
  reportReady.value = false
  contentStale.value = false
  step.value = 0
}

function applyDetail(d: any) {
  Object.assign(form, d || {})
  // 还原整改跟踪表
  const cd = d?.chapter_data
  issueRows.value = (cd && cd.issues ? cd.issues : []).map((r: any[]) => ({
    issue_desc: r[0] || '', issue_level: r[1] || '', issue_basis: r[2] || '',
    issue_action: r[3] || '', issue_owner: r[4] || '', issue_due: r[5] || '',
    issue_verify: r[6] || '',
  }))
  // 还原个人信息逐项核查
  const savedCheck = (cd && cd.pi_check) || []
  piCheckRows.value = PI_CHECK_ITEMS.map(i => {
    const hit = savedCheck.find((c: any) => Number(c.no) === i.no)
    return {
      ...i,
      conclusion: hit?.conclusion || '待核查',
      note: hit?.note || '',
    }
  })
}

/** 新建：仅在本地重置表单，点「保存」后才真正创建草稿（不落库） */
async function createNew() {
  resetForm()
  issueRows.value = []
  // 评估目的 / 评估依据：按标准预置默认值（用户可修改）
  try {
    const std = await getClassificationStandards()
    if (std?.purpose) form.purpose = std.purpose
    if (std?.basis) form.basis = std.basis
  } catch { /* 标准预置失败不阻断编辑 */ }
  basisTouched.value = false
  await fetchPrefill()
}

async function openEditor(id: number) {
  try {
    const d = await getClassificationReport(id)
    resetForm()
    applyDetail(d)
    // 还原评估范围选择
    const sc = d?.asset_scope || {}
    if (!form.scope) form.scope = '全部数据资产'
    if (!form.asset_scope) form.asset_scope = { db: [], file: [] }
    scopeSelection.value = [
      ...(sc.db || []).map((id: number) => 'db:' + id),
      ...(sc.file || []).map((id: number) => 'file:' + id),
    ]
    // 还原选用的分类模板
    form.template_id = d?.template_id || null
    // 评估目的 / 评估依据：老数据为空时按标准补齐
    if (!form.purpose || !form.basis) {
      try {
        const std = await getClassificationStandards()
        if (!form.purpose && std?.purpose) form.purpose = std.purpose
        if (!form.basis && std?.basis) form.basis = std.basis
      } catch { /* 标准预置失败不阻断编辑 */ }
    }
    // 已生成过报告 → 恢复页面内下载入口
    // 注意：这里不能直接置 reportReady=true，
    // 因为 task_report 记录可能是「生成失败 / 生成中断」状态（此时后端会拒绝下载并返回 400）。
    // 真正的可下载状态统一由 fetchGenerationStatus() 按后端状态设置。
    if (d?.report_id) {
      lastReportId.value = d.report_id
      reportReady.value = false
      contentStale.value = !!d.need_regenerate
    }
    await fetchPrefill()
    await checkMissing()
    // 恢复生成状态（若之前有任务在生成，刷新后继续显示进度）
    await fetchGenerationStatus()
  } catch (e: any) {
    ElMessage.error(e?.message || '加载失败')
  }
}


/** 返回报告中心（统一列表） */
function goCenter() {
  router.push('/reports')
}

function buildPayload() {
  const issues = issueRows.value.map(r => [
    r.issue_desc, r.issue_level, r.issue_basis, r.issue_action,
    r.issue_owner, r.issue_due, r.issue_verify,
  ])
  return {
    title: form.title, org_name: form.org_name, credit_code: form.credit_code,
    org_address: form.org_address, org_type: form.org_type, industry: form.industry,
    scope: form.scope, scope_desc: form.scope_desc, asset_scope: form.asset_scope,
    template_id: form.template_id || null,
    report_date: form.report_date,
    confidentiality: form.confidentiality, version: form.version,
    purpose: form.purpose, basis: form.basis, findings: form.findings,
    risks: form.risks, suggestions: form.suggestions,
    processing_info: form.processing_info, measure_info: form.measure_info,
    pi_info: form.pi_info, pi_compliance: form.pi_compliance, pi_scope: form.pi_scope,
    conclusion: form.conclusion, work_plan: form.work_plan,
    chapter_data: { issues, pi_check: piCheckRows.value.map(r => ({
      no: r.no, conclusion: r.conclusion, note: r.note,
    })) },
    task_ids: form.task_ids,
  }
}

async function saveAll() {
  saving.value = true
  try {
    let d: any
    if (!form.id) {
      // 首次保存才创建草稿（点「新建」不落库）
      d = await createClassificationReport(buildPayload())
      ElMessage.success('已创建并保存')
    } else {
      d = await updateClassificationReport(form.id, buildPayload())
      ElMessage.success('已保存')
    }
    applyDetail(d)
    // 首次保存后把新 id 写入路由，刷新页面不丢失
    if (route.query.id !== String(form.id)) {
      router.replace({ path: '/reports/classification', query: { id: String(form.id) } })
    }
    // 已生成过报告后又修改内容 → 需重新生成才能下载到最新版本
    if (lastReportId.value) {
      contentStale.value = !!d.need_regenerate
    }
    await checkMissing()
  } catch (e: any) {
    ElMessage.error(e?.message || '保存失败')
  } finally {
    saving.value = false
  }
}

/** 停止正在进行的报告生成 */
async function stopGeneration() {
  if (!form.id) return
  cancelling.value = true
  try {
    await cancelClassificationGeneration(form.id)
    ElMessage.info('已请求停止生成，请稍候')
  } catch (e: any) {
    ElMessage.error(e?.message || '停止失败')
  } finally {
    cancelling.value = false
  }
}

/** 查询报告生成状态（页面加载/刷新后恢复进度） */
async function fetchGenerationStatus() {
  if (!form.id) return
  try {
    const d: any = await getClassificationGenerationStatus(form.id)
    Object.assign(genStatus, {
      status: d?.status || 'none',
      progress: Number(d?.progress || 0),
      current_step: d?.current_step || '',
      report_id: d?.report_id || null,
      report_no: d?.report_no || null,
      file_size: d?.file_size || null,
      error_message: d?.error_message || null,
      need_regenerate: !!d?.need_regenerate,
      updated_at: d?.updated_at || null,
    })
    if (d?.report_id) lastReportId.value = d.report_id
    // 已有任务在生成 → 恢复轮询（页面刷新后不丢进度）
    if (d?.status === 'generating') {
      reportReady.value = false
      contentStale.value = false
      pollReportReady(d.report_id)
    } else if (d?.status === 'completed') {
      reportReady.value = true
      contentStale.value = !!d?.need_regenerate
    } else {
      // 失败 / 中断 / 未生成：没有可下载文件，隐藏下载按钮，避免点击后 400
      reportReady.value = false
    }
  } catch { /* 状态查询失败不阻断编辑 */ }
}

async function checkMissing() {
  if (!form.id) { missingItems.value = []; return }
  try {
    const d = await getClassificationReportMissing(form.id)
    missingItems.value = d.items || []
  } catch { missingItems.value = [] }
}

// ===== 整改跟踪表 =====
function addIssue() {
  issueRows.value.push({
    issue_desc: '', issue_level: '中', issue_basis: '', issue_action: '',
    issue_owner: '', issue_due: '', issue_verify: '',
  })
}
function removeIssue(i: number) {
  issueRows.value.splice(i, 1)
}


async function generate() {
  if (!form.id) {
    ElMessage.warning('请先保存报告后再生成')
    return
  }
  generating.value = true
  try {
    // 先保存，保证生成的是最新内容
    await updateClassificationReport(form.id, buildPayload())
    const d = await generateClassificationReport(form.id, {
      title: form.title,
      mask_file_content: maskFileContent.value,
      include_detail_appendix: includeDetailAppendix.value,
    })
    missingItems.value = d.missing || []
    lastReportId.value = d.id || null
    reportReady.value = false
    contentStale.value = false
    // 立即切到「生成中」，进度由轮询更新
    genStatus.status = 'generating'
    genStatus.progress = 0
    genStatus.current_step = '排队中'
    if (d.missing_count) {
      ElMessage.warning(`还有 ${d.missing_count} 项未填写完整，仍可生成，未填写的内容将留空`)
    } else {
      ElMessage.success('报告正在生成中（数据量大时需 1-3 分钟），完成后可下载')
    }
    pollReportReady(d.id)
  } catch (e: any) {
    ElMessage.error(e?.message || '生成失败')
  } finally {
    generating.value = false
  }
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/** 轮询生成状态，完成后可下载
 *
 * 轮询上限从 60 秒放宽到 10 分钟：
 * 数据量大时（10w+ 字段）Word 报告生成需要 1-3 分钟，
 * 原先 40 次 × 1.5 秒 = 60 秒就静默结束，用户永远等不到「可下载」。
 * 同时区分「请求超时（继续等）」与「生成失败（停止）」。
 */
const POLL_MAX_TIMES = 120
const POLL_INTERVAL_MS = 5000

async function pollReportReady(reportId: number) {
  for (let i = 0; i < POLL_MAX_TIMES; i += 1) {
    await sleep(POLL_INTERVAL_MS)
    try {
      const data: any = await previewReport(reportId)
      // 同步进度到进度条
      genStatus.status = data?.status || genStatus.status
      genStatus.progress = Number(data?.progress || 0)
      genStatus.current_step = data?.current_step || genStatus.current_step
      if (data?.status === 'completed') {
        reportReady.value = true
        contentStale.value = false
        ElMessage.success('报告已生成，可直接下载')
        return
      }
      if (data?.status === 'failed') {
        ElMessage.error(data?.error_message || '报告生成失败')
        return
      }
    } catch (e: any) {
      // 单次请求超时/网络抖动不终止轮询（报告仍在后台生成）
      const code = e?.code
      if (code && code !== 'ECONNABORTED' && code !== 'ETIMEDOUT') {
        // 非超时类错误连续出现，交由外层提示；这里继续等待一次
      }
    }
  }
  ElMessage.info('报告仍在生成中（数据量大时需 1-3 分钟），请稍后在报告中心查看')
}

/** 下载已生成的报告 */
async function downloadGenerated() {
  if (!lastReportId.value) return
  try {
    await downloadTaskReport(lastReportId.value)
  } catch (e: any) {
    ElMessage.error(e?.message || '下载失败')
  }
}

watch(step, (v) => {
  if (v === 3) checkMissing()
  // 进入「人工填报」步骤时，若内容仍为空则自动用 AI 生成草稿
  if (v === 2 && !aiAutoTriggered.value) {
    aiAutoTriggered.value = true
    const hasContent = ['findings', 'risks', 'suggestions', 'conclusion', 'work_plan',
      'processing_info', 'measure_info', 'pi_info', 'pi_compliance']
      .some(k => (form as any)[k])
    if (!hasContent) generateAiDraft()
  }
})

onMounted(async () => {
  await fetchScopeAssets()
  await fetchTemplates()
  const qid = route.query.id
  if (qid) {
    // 从报告中心进入：打开该档期
    await openEditor(Number(qid))
    // gen=1：报告中心点「下载」但尚未生成 → 定位到「汇总与报告」并自动生成
    // 这是「一次性动作」：必须立刻从路由里去掉，
    // 否则每次刷新页面都会重复触发生成（后端虽会拒绝重复生成，
    // 但用户会看到一堆「已有报告正在生成中」的报错）。
    if (route.query.gen === '1') {
      step.value = 3
      await nextTick()
      const q: any = { ...route.query }
      delete q.gen
      router.replace({ path: route.path, query: q })
      // 只有当前没有正在生成的任务时才自动生成
      await fetchGenerationStatus()
      if (genStatus.status !== 'generating') {
        await generate()
      }
    } else {
      // 普通进入：恢复生成状态（页面刷新后不丢进度）
      await fetchGenerationStatus()
    }
  } else {
    // 新建：仅初始化表单，点「保存」后才落库生成草稿
    await createNew()
    await fetchPrefill()
  }
})
</script>

<style scoped>
.cr-page { display: flex; flex-direction: column; gap: 16px; }
/* 生成选项（附录C 明细表开关） */
.gen-option {
  margin: 12px 0 14px;
  padding: 10px 12px;
  border: 1px dashed var(--border-default);
  border-radius: 8px;
  background: var(--bg-surface-sunken);
}
.gen-option .field-hint { margin-top: 4px; }

.gen-progress { margin-bottom: 14px; }
.gen-progress-step {
  margin-top: 8px;
  font-size: 13px;
  color: var(--fg-subtle);
  display: flex;
  align-items: center;
  gap: 6px;
}
.gen-progress-icon { animation: gen-spin 1.1s linear infinite; }
.gen-progress-tip { color: var(--fg-placeholder); }
@keyframes gen-spin { from { transform: rotate(0); } to { transform: rotate(360deg); } }
.cr-bar { margin-bottom: 0; }

.cr-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.cr-bar-left { display: flex; align-items: baseline; gap: 10px; }
.cr-bar-title { font-size: 15px; font-weight: 600; color: var(--fg-default); }
.cr-bar-sub { font-size: 12px; color: var(--fg-subtle); }
.cr-bar-right { display: flex; align-items: center; gap: 8px; }

.stat-row {
  display: grid; grid-template-columns: repeat(5, 1fr);
  gap: 12px; margin-bottom: 4px;
}
.stat-item {
  padding: 14px 16px;
  background: var(--bg-surface); border: 1px solid var(--border-default); border-radius: 8px;
}
.stat-num { font-size: 20px; font-weight: 700; color: var(--fg-default); line-height: 1.25; }
.stat-cap { font-size: 12px; color: var(--fg-subtle); margin-top: 4px; white-space: nowrap; }

@media (max-width: 1200px) { .stat-row { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 768px)  { .stat-row { grid-template-columns: repeat(2, 1fr); } }

.cr-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.cr-head-left { display: flex; align-items: center; gap: 10px; }
.cr-head-title { font-size: 15px; font-weight: 600; color: var(--fg-default); }
.cr-head-no { font-size: 12px; color: var(--fg-subtle); font-family: monospace; }
.cr-head-right { display: flex; gap: 8px; }

/* 步骤条：与「数据安全风险评估报告」保持一致，
   四个步骤卡片等分占满一整行（窄屏时横向滚动，不再换行挤成两排） */
.stepper {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
  overflow-x: auto;
}
.stepper-item {
  flex: 1 0 auto;
  min-width: 220px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  cursor: pointer;
  border: 1px solid var(--border-default);
  border-radius: 10px;
  background: var(--bg-surface);
  transition: color, background-color, border-color, box-shadow, transform, opacity 0.2s;
}
.stepper-item:hover { border-color: var(--accent-text); }
.stepper-item.active {
  border-color: var(--accent-text);
  background: var(--bg-surface-sunken);
  box-shadow: 0 0 0 3px rgba(46, 134, 171, 0.12);
}
.stepper-item.done { border-color: var(--accent-bright); }
.stepper-dot {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--bg-surface-sunken);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 700;
  flex-shrink: 0;
}
.stepper-item.active .stepper-dot { background: var(--accent-text); color: #fff; }
.stepper-item.done .stepper-dot { background: var(--accent-bright); color: #fff; }
.stepper-text { line-height: 1.25; }
.stepper-title { font-size: 14px; font-weight: 600; color: var(--fg-default); white-space: nowrap; }
.stepper-desc { font-size: 12px; color: var(--fg-subtle); margin-top: 2px; white-space: nowrap; }

.pane { display: flex; flex-direction: column; gap: 14px; }
.card { background: var(--bg-surface); border: 1px solid var(--border-default); border-radius: 10px; }
.card-hd {
  padding: 12px 16px; border-bottom: 1px solid var(--border-subtle);
  font-size: 13px; font-weight: 600; color: var(--fg-default);
  display: flex; align-items: baseline; gap: 10px;
}
.card-hd-sub { font-size: 11px; font-weight: 400; color: var(--fg-subtle); }
.card-bd { padding: 16px; }

.grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0 18px; }
.action-btns { display: flex; gap: 8px; flex-wrap: wrap; }
.tip { font-size: 12px; color: var(--fg-subtle); margin-left: 10px; }

.check-state { display: flex; align-items: center; gap: 8px; font-size: 13px; margin-bottom: 12px; }
/* 标签不换行（如「文件内容脱敏」） */
.nowrap-label :deep(.el-form-item__label) { white-space: nowrap; }
.field-hint { font-size: 12px; color: var(--fg-subtle); line-height: 1.6; margin-top: 4px; }
.gen-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.stale-alert { width: auto; max-width: 100%; }
.ai-btn { margin-left: auto; }
.ai-tag { margin-left: 6px; }
.opt-sub { float: right; color: var(--fg-subtle); font-size: 12px; margin-left: 12px; }
.check-state.ok { color: var(--success-text, #52c41a); }
.check-state.bad { color: var(--danger-text, #ff4d4f); }
.missing-tags { display: flex; gap: 6px; flex-wrap: wrap; }
.missing-tag { cursor: default; }
</style>
