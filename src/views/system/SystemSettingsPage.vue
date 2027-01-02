<template>
  <div class="page-container">
    <div class="page-header"><h2>系统设置</h2></div>
    <el-card shadow="hover">
      <el-tabs v-model="activeTab">
        <!-- 基本设置 -->
        <el-tab-pane label="基本设置" name="basic">
          <el-form label-width="160px" v-loading="basicLoading">
            <el-form-item label="系统名称">
              <el-input
                v-model="basicForm.system_name"
                placeholder="MDCGS"
                maxlength="30"
                show-word-limit
                style="width: 320px"
              />
              <div class="form-hint">显示在登录后页面左上角，留空则使用 MDCGS</div>
            </el-form-item>
            <el-form-item label="自定义LOGO">
              <div class="logo-preview-wrapper" v-if="currentLogoUrl">
                <img :src="currentLogoUrl" class="logo-preview-img" />
                <span class="logo-preview-tip">当前LOGO</span>
              </div>
              <el-upload ref="uploadRef" action="#" :auto-upload="false" :on-change="handleLogoChange">
                <el-button size="small">选择文件</el-button>
              </el-upload>
              <el-button v-if="logoFile" size="small" type="primary" style="margin-left:12px" @click="submitLogo">上传</el-button>
              <div class="form-hint">
                支持 PNG / JPG / GIF / WebP / SVG，大小不超过 2MB。推荐横向比例（如 200×72）或正方形，过大图片会自动等比压缩。
              </div>
            </el-form-item>
            <el-form-item label="数据资产更新任务上限">
              <el-input-number v-model="basicForm.asset_task_limit" :min="1" :max="20" />
            </el-form-item>
            <el-form-item label="分类分级任务上限">
              <el-input-number v-model="basicForm.classify_task_limit" :min="1" :max="20" />
            </el-form-item>
            <el-form-item label="数据概览刷新间隔">
              <el-select v-model="basicForm.refresh_interval" style="width: 200px">
                <el-option label="30秒" :value="30" />
                <el-option label="60秒" :value="60" />
                <el-option label="5分钟" :value="300" />
              </el-select>
            </el-form-item>
            <el-divider content-position="left">界面主题</el-divider>
            <el-form-item label="主题模式">
              <el-radio-group v-model="themeSelection" @change="handleThemeChange">
                <el-radio-button value="light">亮色</el-radio-button>
                <el-radio-button value="dark">暗色</el-radio-button>
                <el-radio-button value="system">跟随系统</el-radio-button>
              </el-radio-group>
              <div class="form-hint">
                切换即时生效，无需保存；选择「跟随系统」时浏览器处于深色模式会自动切换。
                设置保存在本机浏览器，不影响其他用户。顶栏右侧的月亮 / 太阳图标可快速切换。
              </div>
            </el-form-item>
            <el-form-item label="当前生效">
              <el-tag :type="resolvedTheme === 'dark' ? 'info' : 'primary'" effect="plain">
                {{ resolvedTheme === 'dark' ? '暗色' : '亮色' }}
              </el-tag>
            </el-form-item>
            <el-form-item><el-button type="primary" @click="saveBasicSettings">保存设置</el-button></el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- 安全设置 -->
        <el-tab-pane label="安全设置" name="security">
          <el-form label-width="160px" v-loading="securityLoading">
            <el-form-item label="密码最小长度">
              <el-input-number v-model="securityForm.min_length" :min="6" :max="32" />
            </el-form-item>
            <el-form-item label="需大写字母"><el-switch v-model="securityForm.require_uppercase" /></el-form-item>
            <el-form-item label="需小写字母"><el-switch v-model="securityForm.require_lowercase" /></el-form-item>
            <el-form-item label="需数字"><el-switch v-model="securityForm.require_digit" /></el-form-item>
            <el-form-item label="需特殊字符"><el-switch v-model="securityForm.require_special" /></el-form-item>
            <el-form-item label="密码有效期(天)">
              <el-input-number v-model="securityForm.max_age_days" :min="0" :max="365" />
              <div class="lockout-tip">
                密码使用超过 {{ securityForm.max_age_days }} 天后，用户下次登录将被强制要求修改密码；
                填 0 表示不限制有效期。
              </div>
            </el-form-item>
            <el-form-item label="登录失败锁定">
              <el-switch v-model="securityForm.lockout_enabled" />
              <template v-if="securityForm.lockout_enabled">
                <span style="margin-left:12px">失败</span>
                <el-input-number v-model="securityForm.max_attempts" :min="3" :max="10" style="margin-left:4px" />
                <span style="margin-left:12px">次后锁定</span>
                <el-input-number v-model="securityForm.lockout_minutes" :min="1" :max="1440" style="margin-left:4px" />
                <span style="margin-left:4px">分钟</span>
              </template>
              <div v-if="securityForm.lockout_enabled" class="lockout-tip">
                {{ securityForm.lockout_minutes }} 分钟内累计失败 {{ securityForm.max_attempts }} 次后，该账号将被锁定
                {{ securityForm.lockout_minutes }} 分钟。
                计数不是从第一次失败起算：同一窗口内此前的失败同样计入，任意一次登录成功即清零重新计数。
                锁定维度为「账号 + 来源IP」，不影响该账号在其他来源的登录。
              </div>
            </el-form-item>
            <el-form-item label="登录失败渐进延迟">
              <el-switch v-model="securityForm.delay_enabled" />
              <template v-if="securityForm.delay_enabled">
                <span style="margin-left:12px">基础</span>
                <el-input-number v-model="securityForm.delay_base_seconds" :min="1" :max="60" style="margin-left:4px" />
                <span style="margin-left:12px">秒</span>
                <span style="margin-left:12px">上限</span>
                <el-input-number v-model="securityForm.delay_max_seconds" :min="5" :max="600" style="margin-left:4px" />
                <span style="margin-left:4px">秒</span>
              </template>
              <div v-if="securityForm.delay_enabled" class="lockout-tip">
                密码错误次数越多，后续尝试需要等待越久：第 N 次失败后等待 2^N 倍基础秒数，
                最多 {{ securityForm.delay_max_seconds }} 秒。关闭后密码错误立即返回，不再等待。
              </div>
            </el-form-item>
            <el-form-item label="登录 IP 限流">
              <el-switch v-model="securityForm.rate_limit_enabled" />
              <template v-if="securityForm.rate_limit_enabled">
                <span style="margin-left:12px">同一 IP 每</span>
                <el-input-number v-model="securityForm.rate_limit_per_ip" :min="5" :max="200" style="margin-left:4px" />
                <span style="margin-left:12px">次 /</span>
                <el-input-number v-model="securityForm.rate_limit_window_seconds" :min="60" :max="3600" style="margin-left:4px" />
                <span style="margin-left:4px">秒</span>
              </template>
              <div v-if="securityForm.rate_limit_enabled" class="lockout-tip">
                同一 IP 在 {{ securityForm.rate_limit_window_seconds }} 秒窗口内登录尝试超过
                {{ securityForm.rate_limit_per_ip }} 次即被拒绝，用于防止撞库与批量扫号。
                与「登录失败锁定」互补且互相独立：锁定管账号深度（账号 + 来源IP），此项管 IP 广度。
              </div>
            </el-form-item>
            <el-form-item label="会话超时(分钟)">
              <el-input-number v-model="securityForm.timeout_minutes" :min="5" :max="480" />
              <div class="lockout-tip">
                连续 {{ securityForm.timeout_minutes }} 分钟没有任何操作，会话自动失效并要求重新登录；
                每次操作都会重新计时（滑动窗口）。单个会话最长存活
                {{ Math.min(securityForm.timeout_minutes * 8, 1440) }} 分钟
                （空闲超时的 8 倍，上限 24 小时），到期必须重新登录。
              </div>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :loading="securitySaving" @click="saveSecuritySettings">保存设置</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- LDAP设置 -->
        <el-tab-pane label="LDAP设置" name="ldap">
          <el-form label-width="140px" v-loading="ldapLoading">
            <el-form-item label="启用LDAP登录"><el-switch v-model="ldapForm.enabled" /></el-form-item>
            <el-form-item label="服务器地址"><el-input v-model="ldapForm.host" placeholder="ldap.example.com" /></el-form-item>
            <el-form-item label="端口"><el-input-number v-model="ldapForm.port" :min="1" :max="65535" /></el-form-item>
            <el-form-item label="Base DN"><el-input v-model="ldapForm.base_dn" placeholder="dc=example,dc=com" /></el-form-item>
            <el-form-item label="绑定DN"><el-input v-model="ldapForm.bind_dn" /></el-form-item>
            <el-form-item label="绑定密码"><el-input v-model="ldapForm.bind_password" type="password" show-password /></el-form-item>
            <el-form-item label="用户过滤器"><el-input v-model="ldapForm.user_filter" placeholder="(uid={username})" /></el-form-item>
            <el-form-item>
              <el-button type="primary" @click="saveLdapSettings">保存设置</el-button>
              <el-button @click="testLdap" style="margin-left:12px">测试连接</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- 开放接口 -->
        <el-tab-pane label="开放接口" name="api">
          <!-- 服务地址配置 -->
          <el-card shadow="never" style="margin-bottom: 16px">
            <template #header>
              <div style="display: flex; align-items: baseline; gap: 10px">
                <span style="font-size: 14px; font-weight: 600">服务地址配置</span>
                <span style="font-size: 12px; color: var(--el-text-color-secondary)">
                  决定接口文档与示例代码中使用的请求地址
                </span>
              </div>
            </template>

            <el-form :model="addrForm" label-width="150px" style="max-width: 720px">
              <el-form-item label="对外服务地址">
                <el-input v-model="addrForm.base_url" placeholder="如：https://api.example.com（留空则按请求自动识别）" />
                <div style="font-size: 12px; color: var(--el-text-color-secondary); margin-top: 4px">
                  用户访问系统时使用的地址（域名或反向代理后的对外地址），文档示例代码中使用该地址
                </div>
              </el-form-item>
              <el-form-item label="直连后端地址">
                <el-input v-model="addrForm.direct_url" placeholder="如：http://10.0.0.5:8000（选填，仅用于展示）" />
                <div style="font-size: 12px; color: var(--el-text-color-secondary); margin-top: 4px">
                  内网直连后端服务的地址，填写后会一并展示在文档地址栏
                </div>
              </el-form-item>
              <el-form-item>
                <el-button type="primary" :loading="addrSaving" @click="saveAddrConfig">保存</el-button>
                <el-button :loading="addrSaving" @click="resetAddrConfig">恢复自动识别</el-button>
              </el-form-item>
            </el-form>
          </el-card>

          <el-form :model="apiForm" style="margin-bottom: 16px">
            <el-form-item label="密钥名称" style="margin-bottom: 0">
              <el-input v-model="apiForm.name" placeholder="输入密钥名称" style="width: 200px" />
              <el-button type="primary" @click="handleCreateApiKey" style="margin-left: 12px">新建密钥</el-button>
            </el-form-item>
          </el-form>
          <el-table :data="apiKeys" stripe v-loading="apiLoading" style="margin-bottom:16px">
            <el-table-column prop="name" label="密钥名称" min-width="120" />
            <el-table-column prop="key_preview" label="密钥标识" min-width="200" />
            <el-table-column label="可调用接口" min-width="200">
              <template #default="{ row }">
                <span v-if="!row.endpoints || !row.endpoints.length" style="color: var(--el-text-color-secondary)">
                  未授权任何接口
                </span>
                <template v-else>
                  <el-tag
                    v-for="eid in row.endpoints"
                    :key="eid"
                    size="small"
                    effect="plain"
                    style="margin-right: 4px"
                  >
                    {{ scopeOptionName(eid) }}
                  </el-tag>
                </template>
              </template>
            </el-table-column>
            <el-table-column prop="created_at" label="创建时间" min-width="160" />
            <el-table-column label="操作" min-width="180">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click="openScopeDialog(row)">配置接口</el-button>
                <el-button link type="danger" size="small" @click="handleDeleteApiKey(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>

          <!-- API 文档 -->
          <OpenApiDocsPanel :key="docsPanelKey" :api-keys="apiKeys" style="margin-top: 20px" />
        </el-tab-pane>

        <!-- 数据安全应用 -->
        <el-tab-pane label="数据安全应用" name="apps">
          <el-table :data="dataApps" stripe v-loading="appsLoading" style="margin-bottom:16px">
            <el-table-column prop="name" label="应用名称" min-width="120" />
            <el-table-column prop="app_type" label="类型" min-width="100" />
            <el-table-column prop="endpoint_url" label="接口地址" min-width="200" />
            <el-table-column label="操作" min-width="160">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click="handleTestDataApp(row)">测试</el-button>
                <el-button link type="danger" size="small" @click="handleDeleteDataApp(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
          <el-form :model="dataAppForm" label-width="100px">
            <el-form-item label="应用名称"><el-input v-model="dataAppForm.name" placeholder="输入应用名称" /></el-form-item>
            <el-form-item label="应用类型"><el-input v-model="dataAppForm.app_type" placeholder="如: mysql" /></el-form-item>
            <el-form-item label="接口地址"><el-input v-model="dataAppForm.endpoint_url" placeholder="http://..." /></el-form-item>
            <el-form-item><el-button type="primary" @click="handleCreateDataApp">新增对接</el-button></el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- 扫描引擎配置 -->
        <el-tab-pane label="扫描引擎配置" name="engine">
          <el-form label-width="160px" v-loading="engineLoading">
            <el-form-item label="规则引擎并发线程数">
              <el-input-number v-model="engineForm.rule_threads" :min="1" :max="20" />
              <span class="form-item-tip">同时扫描几张表，越大越快但数据库压力也越大</span>
            </el-form-item>
            <el-form-item label="AI分类并发请求数">
              <el-input-number v-model="engineForm.ai_concurrency" :min="1" :max="20" />
              <span class="form-item-tip">同时发几个AI请求，受API限频限制</span>
            </el-form-item>
            <el-form-item label="AI批处理大小">
              <el-input-number v-model="engineForm.ai_batch_size" :min="1" :max="200" />
              <span class="form-item-tip">每个Prompt中包含的字段数</span>
              <el-tooltip content="设置的数量越大，建议同步增加AI模型配置中的超时时间，避免请求超时" placement="top">
                <el-icon style="margin-left: 8px; color: var(--info-text); cursor: help;"><QuestionFilled /></el-icon>
              </el-tooltip>
            </el-form-item>
            <el-form-item label="规则引擎进度权重">
              <el-input-number v-model="engineForm.progress_weight_rule" :min="10" :max="90" :step="5" />
              <span class="form-item-tip">占总进度的百分比（%），与AI分类权重之和为100</span>
            </el-form-item>
            <el-form-item label="AI分类进度权重">
              <el-input-number v-model="engineForm.progress_weight_ai" :min="10" :max="90" :step="5" />
              <span class="form-item-tip">占总进度的百分比（%），与规则引擎权重之和为100</span>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :loading="engineSaving" @click="saveEngineSettings">保存设置</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- AI模型配置 -->
        <el-tab-pane label="AI模型配置" name="ai">
          <div v-loading="aiLoading">
            <!-- 全局AI设置卡片 -->
            <el-card shadow="hover" style="margin-bottom: 16px">
              <template #header>
                <span>AI全局设置</span>
              </template>
              <div class="ai-global-item">
                <div class="ai-toggle-info">
                  <span class="ai-toggle-label">启用AI分类</span>
                  <span class="ai-toggle-desc">开启后，分类任务执行时会对字段进行AI识别；关闭后AI模型配置保留但不会在任务中执行</span>
                </div>
                <el-switch v-model="aiEnabled" @change="handleAiEnabledChange" />
              </div>
              <el-divider style="margin: 12px 0" />
              <div class="ai-global-item">
                <div class="ai-toggle-info">
                  <span class="ai-toggle-label">仅用模版分类数据</span>
                  <span class="ai-toggle-desc">{{ onlyTemplateCategories ? '开启后，AI只能从模板已有的分类中选择，不能超出模板范围' : '关闭后，AI优先匹配模板分类，匹配不到时可根据字段特征自定义分类' }}</span>
                </div>
                <el-switch v-model="onlyTemplateCategories" @change="handleOnlyTemplateChange" />
              </div>
              <el-divider style="margin: 12px 0" />
              <div class="ai-global-item">
                <div class="ai-toggle-info">
                  <span class="ai-toggle-label">AI分类数据来源</span>
                  <span class="ai-toggle-desc">选择哪些信息传递给AI进行分类，取消勾选可避免敏感信息外泄给大模型</span>
                </div>
                <el-checkbox-group v-model="classifySourcesList" @change="handleClassifySourcesChange as any">
                  <el-checkbox value="column_name" label="column_name">字段名</el-checkbox>
                  <el-checkbox value="column_comment" label="column_comment">字段注释</el-checkbox>
                  <el-checkbox value="sample_values" label="sample_values">样本数据</el-checkbox>
                </el-checkbox-group>
              </div>
              <el-divider style="margin: 12px 0" />
              <div class="ai-global-item">
                <div class="ai-toggle-info">
                  <span class="ai-toggle-label">知识库检索</span>
                  <span class="ai-toggle-desc">
                    开启后，AI分类时会检索知识库文档作为参考依据，提高分类准确率
                  </span>
                </div>
                <el-switch v-model="knowledgeBaseEnabled" @change="handleKnowledgeBaseChange" />
              </div>
              <el-alert
                v-if="knowledgeBaseEnabled"
                type="warning"
                :closable="false"
                show-icon
                style="margin-top: 12px"
              >
                <template #title>
                  知识库已启用，任务执行时长可能增加
                </template>
                <template #default>
                  AI分类时需检索知识库文档并生成搜索词，任务总时长可能增加 30-60 秒
                </template>
              </el-alert>
            </el-card>

            <!-- 配置列表 -->
            <el-card shadow="hover" style="margin-bottom: 16px">
              <template #header>
                <div class="ai-config-header">
                  <span>AI模型配置列表</span>
                  <el-button size="small" type="primary" @click="openCreateConfig">新建配置</el-button>
                </div>
              </template>
              <el-table :data="aiConfigs" stripe empty-text="暂无配置">
                <el-table-column prop="config_name" label="名称" min-width="120" />
                <el-table-column prop="model_name" label="模型" min-width="160" />
                <el-table-column prop="api_base" label="API地址" min-width="160" show-overflow-tooltip>
                  <template #default="{ row }">
                    <span>{{ row.api_base || '默认' }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="激活状态" width="90" align="center">
                  <template #default="{ row }">
                    <el-tag :type="row.is_active ? 'success' : 'info'" size="small">
                      {{ row.is_active ? '已激活' : '未激活' }}
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="220" fixed="right">
                  <template #default="{ row }">
                    <el-button v-if="!row.is_active" link type="primary" size="small" @click="handleActivateConfig(row)">激活</el-button>
                    <el-button link type="primary" size="small" @click="handleEditConfig(row)">编辑</el-button>
                    <el-button link type="primary" size="small" @click="handleTestConfig(row)">测试</el-button>
                    <el-button v-if="!row.is_locked" link type="danger" size="small" @click="handleDeleteConfig(row)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </el-card>

            <!-- 编辑/新建表单 + 右侧数据源说明 -->
            <el-row v-if="showConfigForm" :gutter="16">
              <el-col :span="15">
            <el-card shadow="hover">
              <template #header>
                <span>{{ isEditingConfig ? '编辑配置' : '新建配置' }}</span>
              </template>
              <el-form :model="configForm" label-width="140px">
                <el-form-item label="配置名称" required>
                  <el-input v-model="configForm.config_name" placeholder="输入配置名称" />
                </el-form-item>
                <el-form-item label="Provider">
                  <div style="width: 100%">
                    <el-select
                      v-model="selectedProviderCode"
                      filterable
                      allow-create
                      placeholder="选择或输入厂商"
                      style="width: 100%"
                      :loading="providersLoading"
                      @change="handleProviderChange"
                    >
                      <el-option
                        v-for="p in aiProviders"
                        :key="p.code"
                        :label="p.name"
                        :value="p.code"
                      >
                        <div class="ai-option-row">
                          <span>{{ p.name }}</span>
                          <span v-if="p.api_base" class="ai-option-api">{{ p.api_base }}</span>
                        </div>
                      </el-option>
                    </el-select>
                    <div v-if="configForm.provider" class="ai-form-hint">
                      Provider 值：<b>{{ configForm.provider }}</b>
                      <span v-if="selectedProviderChannel"> · 请求通道：{{ selectedProviderChannel }}</span>
                      <span v-if="selectedProviderHint">{{ selectedProviderHint }}</span>
                    </div>
                  </div>
                </el-form-item>
                <el-form-item label="模型名称" required>
                  <template #label>
                    <span class="ai-field-label">
                      模型名称
                      <el-tooltip placement="top" :enterable="false">
                        <template #content>
                          <div class="ai-model-tip">
                            <p>模型名本身带 <b>/</b> 时，必须手动加上 LiteLLM 的<b>请求通道前缀</b>，否则请求会报
                              <b>LLM Provider NOT provided</b>（LiteLLM 会把斜杠前那段当成厂商通道，但它不认识）。</p>
                            <p><b>举例</b>：SiliconFlow 的模型标识本身就带斜杠 ——</p>
                            <p class="ai-model-tip-eg">❌ deepseek-ai/DeepSeek-V4-Flash</p>
                            <p class="ai-model-tip-eg">✅ openai/deepseek-ai/DeepSeek-V4-Flash</p>
                            <p>模型名<b>不含</b>斜杠时（如 Qwen3.8-27B），系统会按上方 Provider 自动补前缀，无需手写。</p>
                          </div>
                        </template>
                        <el-icon class="ai-field-label-icon"><QuestionFilled /></el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                  <div style="display: flex; gap: 8px; width: 100%">
                    <el-select
                      v-model="configForm.model_name"
                      filterable
                      allow-create
                      placeholder="选择或输入模型"
                      style="flex: 1"
                      :loading="modelsLoading"
                    >
                      <el-option v-for="m in modelOptions" :key="m" :label="m" :value="m" />
                    </el-select>
                    <el-button :loading="fetchingLiveModels" @click="handleFetchLiveModels">按 Key 拉取</el-button>
                  </div>
                </el-form-item>
                <el-form-item label="API地址">
                  <el-input v-model="configForm.api_base" placeholder="留空使用LiteLLM默认" />
                </el-form-item>
                <el-form-item label="API Key">
                  <el-input v-model="configForm.api_key" type="password" show-password :placeholder="isEditingConfig ? '留空不修改' : '输入API Key'" />
                </el-form-item>
                <el-row :gutter="16">
                  <el-col :span="8">
                    <el-form-item label="Max Tokens">
                      <template #label>
                        <span>Max Tokens</span>
                        <el-tooltip content="模型每次请求的最大输出 Token 数。0 表示不限制，由模型自行决定输出长度（取决于模型最大上下文）。值越大处理能力越强，但响应时间也越长。当 AI 返回内容为空时，可以尝试增大此值或减少每批处理的字段数量" placement="top">
                          <el-icon style="margin-left: 4px; cursor: pointer;"><QuestionFilled /></el-icon>
                        </el-tooltip>
                      </template>
                      <el-input-number v-model="configForm.max_tokens" :min="0" :max="128000" :step="1024" />
                    </el-form-item>
                  </el-col>
                  <el-col :span="8">
                    <el-form-item label="温度">
                      <el-input-number v-model="configForm.temperature" :min="0" :max="2" :step="0.1" :precision="1" />
                    </el-form-item>
                  </el-col>
                  <el-col :span="8">
                    <el-form-item label="Top-P">
                      <el-input-number v-model="configForm.top_p" :min="0" :max="1" :step="0.05" :precision="2" />
                    </el-form-item>
                  </el-col>
                </el-row>
                <el-row :gutter="16">
                  <el-col :span="8">
                    <el-form-item label="超时(秒)">
                      <div style="display: flex; align-items: center; gap: 8px">
                        <el-input-number v-model="configForm.timeout_seconds" :min="10" :max="600" />
                        <el-tooltip content="AI请求超时时间（秒）。批处理数量越大或模型越慢，建议将此值调大，通常50个字段批处理建议≥300秒" placement="top">
                          <el-icon style="color: var(--info-text); cursor: help;"><QuestionFilled /></el-icon>
                        </el-tooltip>
                      </div>
                    </el-form-item>
                  </el-col>
                  <el-col :span="8">
                    <el-form-item label="批大小">
                      <el-input-number v-model="configForm.batch_size" :min="1" :max="200" />
                    </el-form-item>
                  </el-col>
                  <el-col :span="8">
                    <el-form-item label="重试次数">
                      <el-input-number v-model="configForm.max_retries" :min="0" :max="10" />
                    </el-form-item>
                  </el-col>
                </el-row>
                <el-form-item label="System Prompt（附加说明）">
                  <template #label>
                    <span>System Prompt（附加说明）</span>
                    <el-tooltip content="不影响输出格式，仅作为额外上下文提供给 AI。系统输出格式已固定写死在后端代码中，此处修改不会影响分类结果格式" placement="top">
                      <el-icon style="margin-left: 4px; cursor: pointer;"><QuestionFilled /></el-icon>
                    </el-tooltip>
                  </template>
                  <el-input v-model="configForm.system_prompt" type="textarea" :rows="3" placeholder="（可选）附加说明，不影响输出格式" />
                </el-form-item>
                <el-form-item label="User Prompt（附加说明）">
                  <template #label>
                    <span>User Prompt（附加说明）</span>
                    <el-tooltip content="不影响输出格式，仅作为额外上下文提供给 AI。系统输出格式已固定写死在后端代码中，此处修改不会影响分类结果格式" placement="top">
                      <el-icon style="margin-left: 4px; cursor: pointer;"><QuestionFilled /></el-icon>
                    </el-tooltip>
                  </template>
                  <el-input v-model="configForm.user_prompt_template" type="textarea" :rows="3" placeholder="（可选）附加说明，不影响输出格式" />
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" :loading="configSaving" @click="handleSaveConfig">保存</el-button>
                  <el-button :loading="testingConfig" type="success" @click="handleTestFormConfig">联通性测试</el-button>
                  <el-button @click="showConfigForm = false">取消</el-button>
                </el-form-item>
              </el-form>
            </el-card>
              </el-col>
              <el-col :span="9">
                <el-card shadow="hover" class="ai-source-card">
                  <template #header>
                    <span>填写说明与数据来源</span>
                  </template>
                  <div class="ai-source-desc">
                    <p><b>Provider</b>：选择厂商后自动填入 LiteLLM 前缀与官方接口地址；也可直接输入前缀（openai / deepseek / claude / anthropic / gemini）。用 OneAPI 等代理时通常填 openai。</p>
                    <p><b>模型名称</b>：下拉为在线获取的厂商模型列表；点「按 Key 拉取」会用已填的 API Key 请求厂商自己的模型接口，得到该 Key 实际可用的模型。部分厂商需填写专属模型ID（如火山方舟的推理接入点ID），可直接手工输入。</p>
                    <p><b>API地址</b>：选择厂商后自动填入，可手工修改；有代理时填代理地址，留空用 LiteLLM 内置默认地址。</p>
                  </div>
                  <el-divider style="margin: 12px 0" />
                  <div class="ai-source-desc">
                    <p><b>L1 在线目录</b>：models.dev 提供的厂商清单与官方接口地址，自动获取，24 小时更新一次。</p>
                    <p><b>L2 LiteLLM 清单</b>：LiteLLM 官方模型清单，在线不可达时自动兜底。</p>
                    <p><b>L3 手工输入</b>：厂商与模型下拉均可直接输入，适用于 OneAPI 等代理场景。</p>
                    <p class="ai-source-note">自动填充仅为预填，接口地址与模型名称随时可以手工修改。</p>
                  </div>
                  <el-divider style="margin: 12px 0" />
                  <div class="ai-source-status">
                    <div v-for="s in aiSourceList" :key="s.key" class="ai-source-row">
                      <span class="ai-source-name">{{ s.name }}</span>
                      <el-tag :type="s.available ? 'success' : 'info'" size="small" effect="plain">
                        {{ s.available ? '可用' : '不可用' }}
                      </el-tag>
                      <span class="ai-source-meta">{{ s.item_count }} 家 / {{ s.model_count }} 模型</span>
                      <span class="ai-source-meta">{{ s.timeText }}</span>
                    </div>
                  </div>
                  <el-divider style="margin: 12px 0" />
                  <div class="ai-source-actions">
                    <el-button size="small" :loading="refreshingSource === 'models_dev'" @click="handleRefreshSource('models_dev')">拉取 models.dev 最新数据</el-button>
                    <el-button size="small" :loading="refreshingSource === 'litellm'" @click="handleRefreshSource('litellm')">更新 LiteLLM 模型清单</el-button>
                  </div>
                  <div v-if="aiSourceHint" class="ai-source-note" style="margin-top: 8px">{{ aiSourceHint }}</div>
                </el-card>
              </el-col>
            </el-row>

            <!-- 知识库管理（全局） -->
            <el-card shadow="hover" style="margin-bottom: 16px">
              <template #header>
                <div class="ai-config-header">
                  <span>知识库管理</span>
                  <div>
                    <el-upload
                      ref="knowledgeUploadRef"
                      action="#"
                      :auto-upload="false"
                      :on-change="handleKnowledgeFileChange"
                      :accept="'.txt,.pdf,.doc,.docx'"
                      :show-file-list="false"
                    >
                      <el-button size="small" type="primary">上传文档</el-button>
                    </el-upload>
                  </div>
                </div>
              </template>
              <div style="color: var(--info-text); font-size: 12px; padding: 0 0 12px 0; border-bottom: 1px solid var(--el-border-color-light); margin-bottom: 12px">
                支持上传 TXT、PDF、Word（.doc/.docx）格式文件。上传后系统自动提取文本、分块并提取关键词，AI分类时将根据字段特征检索匹配的知识块作为参考依据。
              </div>
              <el-table :data="knowledgeList" stripe empty-text="暂无知识库文档" v-loading="knowledgeLoading" style="margin-bottom: 12px" @row-click="handleKnowledgeRowClick">
                <el-table-column prop="title" label="文档标题" min-width="160" />
                <el-table-column prop="file_name" label="文件名" min-width="160" show-overflow-tooltip />
                <el-table-column prop="chunk_count" label="分块数" width="70" align="center" />
                <el-table-column label="命中次数" width="80" align="center">
                  <template #default="{ row }">
                    <el-tag v-if="(row.hit_count || 0) > 0" size="small" type="warning" effect="plain" style="cursor: pointer;" @click.stop="handleKnowledgeRowClick(row)">
                      {{ row.hit_count || 0 }}
                    </el-tag>
                    <span v-else style="color: var(--fg-disabled); font-size: 12px;">0</span>
                  </template>
                </el-table-column>
                <el-table-column label="最近命中" width="150">
                  <template #default="{ row }">
                    <span v-if="row.last_hit_at" style="font-size: 12px; color: var(--info-text);">{{ formatTime(row.last_hit_at) }}</span>
                    <span v-else style="color: var(--fg-disabled); font-size: 12px;">-</span>
                  </template>
                </el-table-column>
                <el-table-column prop="created_at" label="上传时间" width="150" />
                <el-table-column label="操作" width="120">
                  <template #default="{ row }">
                    <el-button link type="primary" size="small" @click.stop="handleKnowledgeRowClick(row)">查看</el-button>
                    <el-button link type="danger" size="small" @click.stop="handleDeleteKnowledge(row)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>

              <!-- 知识库命中详情弹窗 -->
              <el-dialog v-model="knowledgeHitDialogVisible" :title="`命中详情 - ${knowledgeHitDialogTitle}`" width="80%" top="5vh" @close="knowledgeHitDialogVisible = false">
                <el-table :data="knowledgeHitList" stripe v-loading="knowledgeHitLoading" style="width: 100%">
                  <el-table-column prop="asset_name" label="资产" min-width="120" />
                  <el-table-column prop="database_name" label="库" min-width="120" />
                  <el-table-column prop="table_name" label="表" min-width="120" />
                  <el-table-column prop="column_name" label="字段" min-width="120" />
                  <el-table-column prop="task_id" label="任务ID" width="80" align="center" />
                  <el-table-column label="命中时间" min-width="150">
                    <template #default="{ row }">
                      {{ formatTime(row.hit_at) }}
                    </template>
                  </el-table-column>
                </el-table>
                <div class="pagination-wrapper" v-if="knowledgeHitTotal > 0">
                  <el-pagination
                    v-model:current-page="knowledgeHitPage"
                    :page-size="knowledgeHitPageSize"
                    :total="knowledgeHitTotal"
                    layout="total, prev, pager, next"
                    @current-change="loadKnowledgeHits"
                    small
                  />
                </div>
              </el-dialog>
            </el-card>
          </div>
        </el-tab-pane>

        <!-- 插件管理 -->
        <el-tab-pane label="插件管理" name="plugins">
          <div v-loading="pluginsLoading">
            <el-alert
              type="info"
              :closable="false"
              show-icon
              style="margin-bottom: 16px"
            >
              <template #title>
                插件说明
              </template>
              <template #default>
                <div style="font-size: 13px; line-height: 1.8">
                  <p>插件是系统的功能扩展单元，例如数据库驱动、数据分析工具等。</p>
                  <p>安装流程：<strong>下载文件 → 上传 → 检测 → 部署</strong></p>
                  <p>请先根据指引从官网下载对应文件，然后上传到系统，检测通过后部署即可生效。</p>
                  <p>这种方式构建 Docker 镜像时无需包含各种驱动，按需安装，减小镜像体积。</p>
                </div>
              </template>
            </el-alert>

            <el-table :data="plugins" stripe empty-text="暂无可用插件">
              <el-table-column prop="display_name" label="插件名称" min-width="140" />
              <el-table-column prop="description" label="说明" min-width="200" show-overflow-tooltip />
              <el-table-column label="状态" width="120">
                <template #default="{ row }">
                  <el-tag v-if="row.installed" type="success" size="small">已部署</el-tag>
                  <el-tag v-else-if="row.file_valid" type="warning" size="small">待部署</el-tag>
                  <el-tag v-else-if="row.file_exists" type="info" size="small">待检测</el-tag>
                  <el-tag v-else type="info" size="small" effect="plain">未上传</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="file_size" label="文件大小" width="90" />
              <el-table-column prop="version" label="版本" width="90" />
              <el-table-column label="操作" min-width="340" fixed="right">
                <template #default="{ row }">
                  <div class="plugin-actions">
                    <!-- 下载指引 -->
                    <el-button size="small" link type="primary" @click="handleShowInstructions(row)">指引</el-button>

                    <!-- 未部署状态：上传 + 删除文件 + 检测 + 部署 -->
                    <template v-if="!row.installed">
                      <el-upload
                        ref="pluginUploadRefs"
                        action="#"
                        :auto-upload="false"
                        :show-file-list="false"
                        :on-change="(file) => handlePluginFileChange(row.name, file)"
                      >
                        <el-button
                          size="small"
                          :disabled="uploadingName === row.name"
                          :loading="uploadingName === row.name"
                        >上传</el-button>
                      </el-upload>

                      <el-button
                        v-if="row.file_exists"
                        size="small"
                        type="danger"
                        plain
                        :loading="deletingName === row.name"
                        @click="handleDeletePluginFile(row)"
                      >删除文件</el-button>

                      <el-button
                        v-if="row.file_exists && !row.file_valid"
                        size="small"
                        type="warning"
                        :loading="validatingName === row.name"
                        :disabled="validatingName !== ''"
                        @click="handleValidatePlugin(row)"
                      >检测</el-button>

                      <el-button
                        v-if="row.file_valid"
                        size="small"
                        type="primary"
                        :loading="deployingName === row.name"
                        :disabled="deployingName !== ''"
                        @click="handleDeployPlugin(row)"
                      >部署</el-button>
                    </template>

                    <!-- 已部署状态：已就绪标签 + 重新上传 + 卸载 -->
                    <template v-if="row.installed">
                      <el-tag type="success" size="small" effect="plain">已就绪</el-tag>
                      <el-button
                        size="small"
                        :loading="reUploadingName === row.name"
                        @click="handleReUploadPlugin(row)"
                      >重新上传</el-button>
                      <el-button
                        size="small"
                        type="danger"
                        plain
                        :loading="uninstallingName === row.name"
                        @click="handleUninstallPlugin(row)"
                      >卸载</el-button>
                    </template>

                    <!-- 隐藏文件输入，用于重新上传 -->
                    <input
                      type="file"
                      :ref="(el) => setReUploadInputRef(row.name, el)"
                      style="display:none"
                      @change="(e) => handleReUploadFileChange(row.name, e)"
                    />
                  </div>
                </template>
              </el-table-column>
            </el-table>
          </div>

          <!-- 下载指引弹窗 -->
          <el-dialog v-model="instructionsVisible" :title="`下载指引 - ${instructionsTitle}`" width="580px">
            <div style="line-height: 1.8; font-size: 13px">
              <div v-if="instructionsData.source" style="margin-bottom: 8px">
                <strong>下载来源：</strong>{{ instructionsData.source }}
              </div>
              <div v-if="instructionsData.url" style="margin-bottom: 8px">
                <strong>下载地址：</strong>
                <el-link type="primary" :href="instructionsData.url" target="_blank">{{ instructionsData.url }}</el-link>
              </div>
              <div v-if="instructionsData.file_pattern" style="margin-bottom: 8px">
                <strong>文件命名规则：</strong>
                <code>{{ instructionsData.file_pattern }}</code>
              </div>
              <div v-if="instructionsData.version_required" style="margin-bottom: 8px">
                <strong>版本要求：</strong>{{ instructionsData.version_required }}
              </div>
              <div v-if="instructionsData.notes" style="margin-bottom: 8px">
                <strong>注意事项：</strong>
                <pre style="white-space: pre-wrap; font-size: 12px; background: var(--bg-canvas); padding: 8px; border-radius: 4px; margin-top: 4px">{{ instructionsData.notes }}</pre>
              </div>
              <el-divider />
              <div style="font-size: 12px; color: var(--warning-text)">
                ⚠️ 上传后保持原文件名不变，不要重命名，否则检测会失败。
              </div>
            </div>
            <template #footer>
              <el-button @click="instructionsVisible = false">知道了</el-button>
            </template>
          </el-dialog>
        </el-tab-pane>

        <!-- 告警对象 -->
        <el-tab-pane label="告警对象" name="notify">
          <div v-loading="notifyLoading">
            <el-alert type="info" :closable="false" show-icon style="margin-bottom: 16px">
              <template #title>告警规则触发后，会把消息推送到此处<b>启用中的 Webhook 对象</b>。</template>
              <div style="font-size: 12px; line-height: 1.7">
                人员类型对象当前仅做登记（姓名/邮箱/电话/职位/部门），邮件与短信发送暂未开放，用于后续扩展。
              </div>
            </el-alert>

            <div class="notify-toolbar">
              <el-input
                v-model="notifyKeyword"
                placeholder="搜索名称"
                clearable
                size="small"
                style="width: 200px"
                @clear="fetchNotifyTargets"
                @keyup.enter="fetchNotifyTargets"
              />
              <el-select
                v-model="notifyTypeFilter"
                placeholder="全部类型"
                clearable
                size="small"
                style="width: 130px"
                @change="fetchNotifyTargets"
              >
                <el-option label="人员" value="person" />
                <el-option label="Webhook" value="webhook" />
              </el-select>
              <el-button size="small" @click="fetchNotifyTargets">刷新</el-button>
              <div style="margin-left: auto">
                <el-button type="primary" size="small" @click="openNotifyForm()">新增告警对象</el-button>
              </div>
            </div>

            <el-table
              :data="notifyTargets"
              stripe
              v-loading="notifyLoading"
              empty-text="暂无告警对象，点击右上角新增"
              :header-cell-style="{ background: 'var(--bg-canvas)', color: 'var(--fg-muted)', fontWeight: 600 }"
            >
              <el-table-column prop="name" label="名称" min-width="130" show-overflow-tooltip />
              <el-table-column label="类型" width="100" align="center">
                <template #default="{ row }">
                  <el-tag :type="row.target_type === 'webhook' ? 'primary' : 'info'" size="small">
                    {{ row.target_type === 'webhook' ? 'Webhook' : '人员' }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="联系方式" min-width="180" show-overflow-tooltip>
                <template #default="{ row }">
                  <span :class="{ 'text-muted': !row.email && !row.phone }">
                    {{ [row.email, row.phone].filter(Boolean).join(' / ') || '-' }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column label="职位/部门" min-width="150" show-overflow-tooltip>
                <template #default="{ row }">
                  <span :class="{ 'text-muted': !row.position && !row.department }">
                    {{ [row.position, row.department].filter(Boolean).join(' / ') || '-' }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column label="Webhook 地址" min-width="200" show-overflow-tooltip>
                <template #default="{ row }">
                  <span :class="{ 'text-muted': !row.webhook_url }">{{ row.webhook_url || '-' }}</span>
                </template>
              </el-table-column>
              <el-table-column label="协议" width="100" align="center">
                <template #default="{ row }">
                  <span v-if="row.target_type === 'webhook'">
                    {{ protocolLabel(row.webhook_protocol) }}
                  </span>
                  <span v-else class="text-muted">-</span>
                </template>
              </el-table-column>
              <el-table-column label="最近推送" width="120" align="center">
                <template #default="{ row }">
                  <el-tooltip
                    v-if="row.target_type === 'webhook' && row.last_test_ok !== null && row.last_test_ok !== undefined"
                    :content="row.last_test_msg || ''"
                    placement="top"
                  >
                    <el-tag :type="row.last_test_ok ? 'success' : 'danger'" size="small" effect="plain">
                      {{ row.last_test_ok ? '成功' : '失败' }}
                    </el-tag>
                  </el-tooltip>
                  <span v-else class="text-muted">-</span>
                </template>
              </el-table-column>
              <el-table-column label="状态" width="90" align="center">
                <template #default="{ row }">
                  <el-tag :type="row.enabled ? 'success' : 'info'" size="small" effect="plain">
                    {{ row.enabled ? '启用' : '停用' }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="230" align="center" fixed="right">
                <template #default="{ row }">
                  <el-button link type="primary" size="small" @click="openNotifyForm(row as NotifyTargetItem)">编辑</el-button>
                  <el-button
                    v-if="row.target_type === 'webhook'"
                    link
                    type="primary"
                    size="small"
                    @click="handleTestSavedTarget(row as NotifyTargetItem)"
                  >
                    发送测试
                  </el-button>
                  <el-button link type="danger" size="small" @click="handleDeleteTarget(row as NotifyTargetItem)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>

            <!-- 新增/编辑弹窗 -->
            <el-dialog
              v-model="notifyFormVisible"
              :title="notifyForm.id ? '编辑告警对象' : '新增告警对象'"
              width="560px"
              :close-on-click-modal="false"
            >
              <el-form :model="notifyForm" label-width="92px">
                <el-form-item label="类型" required>
                  <el-radio-group v-model="notifyForm.target_type">
                    <el-radio value="person">人员</el-radio>
                    <el-radio value="webhook">Webhook</el-radio>
                  </el-radio-group>
                </el-form-item>
                <el-form-item :label="notifyForm.target_type === 'webhook' ? '名称' : '姓名'" required>
                  <el-input
                    v-model="notifyForm.name"
                    :placeholder="notifyForm.target_type === 'webhook' ? '如：钉钉群机器人' : '如：张三'"
                    maxlength="100"
                    show-word-limit
                  />
                </el-form-item>

                <template v-if="notifyForm.target_type === 'person'">
                  <el-form-item label="邮箱">
                    <el-input v-model="notifyForm.email" placeholder="选填" maxlength="100" />
                  </el-form-item>
                  <el-form-item label="电话">
                    <el-input v-model="notifyForm.phone" placeholder="选填" maxlength="50" />
                  </el-form-item>
                  <el-form-item label="职位">
                    <el-input v-model="notifyForm.position" placeholder="选填" maxlength="100" />
                  </el-form-item>
                  <el-form-item label="部门">
                    <el-input v-model="notifyForm.department" placeholder="选填" maxlength="100" />
                  </el-form-item>
                </template>

                <template v-else>
                  <el-form-item label="Webhook" required>
                    <el-input
                      v-model="notifyForm.webhook_url"
                      placeholder="https://example.com/webhook"
                      maxlength="500"
                    />
                    <div class="form-hint">告警触发后向该地址 POST JSON</div>
                  </el-form-item>
                  <el-form-item label="协议类型" required>
                    <el-select v-model="notifyForm.webhook_protocol" style="width: 100%">
                      <el-option label="钉钉机器人" value="dingtalk" />
                      <el-option label="企业微信机器人" value="wecom" />
                      <el-option label="通用 JSON（自建接收端）" value="generic" />
                    </el-select>
                    <div class="form-hint">
                      钉钉/企业微信会按 msgtype=text 格式发送，并校验返回的 errcode；通用 JSON 发送完整业务字段。
                    </div>
                  </el-form-item>
                  <el-form-item label="消息关键字">
                    <div class="webhook-keyword-box">
                      <el-tag type="primary" size="small">{{ webhookKeyword }}</el-tag>
                      <span class="webhook-keyword-tip">
                        推送消息会自动带上该关键字。若使用钉钉/企业微信机器人并开启了「自定义关键词」，
                        请在机器人后台把 <b>{{ webhookKeyword }}</b> 加入关键词列表，否则消息会被拒收。
                      </span>
                    </div>
                  </el-form-item>
                  <el-form-item label="签名密钥">
                    <el-input
                      v-model="notifyForm.webhook_secret"
                      :placeholder="notifyForm.hasWebhookSecret ? '已配置，留空表示不修改' : '选填，填写后请求头带 X-MDCGS-Signature'"
                      maxlength="200"
                    />
                  </el-form-item>
                  <el-form-item label="连通性">
                    <el-button size="small" :loading="webhookTesting" @click="handleTestUnsavedWebhook">
                      发送测试消息
                    </el-button>
                    <span
                      v-if="webhookTestResult"
                      class="webhook-test-result"
                      :class="webhookTestResult.success ? 'ok' : 'fail'"
                    >
                      {{ webhookTestResult.success ? '成功' : '失败' }}：{{ webhookTestResult.detail }}
                    </span>
                  </el-form-item>
                </template>

                <el-form-item label="启用">
                  <el-switch v-model="notifyForm.enabledBool" />
                </el-form-item>
                <el-form-item label="备注">
                  <el-input v-model="notifyForm.remark" type="textarea" :rows="2" placeholder="选填" maxlength="500" />
                </el-form-item>
              </el-form>
              <template #footer>
                <el-button @click="notifyFormVisible = false">取消</el-button>
                <el-button type="primary" :loading="notifySaving" @click="handleSaveTarget">确定</el-button>
              </template>
            </el-dialog>
          </div>
        </el-tab-pane>

        <!-- 授权管理 -->
        <el-tab-pane label="授权管理" name="license">
          <div v-loading="licenseLoading">
            <!-- 状态展示 -->
            <el-alert
              v-if="licenseInfo.activated"
              :title="`已激活 - 剩余 ${licenseInfo.remaining_days} 天`"
              type="success"
              :closable="false"
              style="margin-bottom: 20px"
            >
              <template #default>
                <div>授权开始时间: {{ licenseInfo.start_time || '-' }}</div>
                <div>授权结束时间: {{ licenseInfo.end_time || '-' }}</div>
                <div>机器码: {{ licenseInfo.machine_code }}</div>
              </template>
            </el-alert>

            <el-alert
              v-else
              :title="licenseInfo.status"
              type="warning"
              :closable="false"
              style="margin-bottom: 20px"
            >
              <template #default>
                <div>机器码: {{ licenseInfo.machine_code }}</div>
                <div style="color: var(--info-text); font-size: 12px; margin-top: 4px;">请输入授权码进行激活</div>
              </template>
            </el-alert>

            <!-- 激活表单 -->
            <el-form label-width="120px" style="max-width: 600px">
              <el-form-item label="机器码">
                <el-input :value="licenseInfo.machine_code" readonly />
              </el-form-item>
              <el-form-item label="授权码">
                <el-input
                  v-model="licenseKeyForm.license_key"
                  placeholder="请输入授权码"
                  type="textarea"
                  :rows="3"
                />
              </el-form-item>
              <el-form-item>
                <el-button type="primary" @click="handleActivateLicense" :loading="activateLoading">
                  激活授权
                </el-button>
                <el-button v-if="licenseInfo.activated" type="danger" @click="handleDeactivateLicense" style="margin-left: 12px">
                  注销授权
                </el-button>
              </el-form-item>
            </el-form>
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>

  <!-- API Key 显示弹窗 -->
  <el-dialog v-model="showKeyDialog" title="密钥已创建" width="520px" :close-on-click-modal="false">
    <div style="color: var(--warning-text); font-size: 13px; margin-bottom: 12px">请立即复制并保存，关闭后将无法再次查看完整密钥</div>
    <el-input
      ref="keyInputRef"
      :model-value="shownKey"
      readonly
      :rows="3"
      type="textarea"
      style="font-family: monospace; font-size: 13px"
      @focus="(e: any) => e.target?.select()"
    />
    <template #footer>
      <el-button type="primary" @click="copyApiKey">复制密钥</el-button>
      <el-button @click="showKeyDialog = false">已保存，关闭</el-button>
    </template>
  </el-dialog>

  <!-- 密钥可调用接口配置弹窗 -->
  <el-dialog v-model="scopeDialogVisible" title="配置密钥可调用接口" width="640px">
    <div style="font-size: 12px; color: var(--el-text-color-secondary); margin-bottom: 12px">
      勾选该密钥允许调用的开放接口（至少勾选一个）。未勾选的接口该密钥将无法调用。
    </div>
    <el-checkbox-group v-model="scopeSelected" style="display: flex; flex-direction: column; gap: 8px">
      <el-checkbox
        v-for="opt in scopeOptions"
        :key="opt.id"
        :value="opt.id"
      >
        <span style="font-weight: 500">{{ opt.name }}</span>
        <code style="margin-left: 8px; font-size: 12px">{{ opt.method }} {{ opt.path }}</code>
        <el-tag v-if="!opt.auth" size="small" type="success" effect="plain" style="margin-left: 6px">无需认证</el-tag>
      </el-checkbox>
    </el-checkbox-group>
    <template #footer>
      <el-button type="primary" :loading="scopeSaving" @click="saveScope">保存</el-button>
      <el-button @click="scopeDialogVisible = false">取消</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
const themeSelection = ref<ThemeMode>(themeMode.value)
const handleThemeChange = (val: string | number | boolean | undefined) => {
  if (val === 'light' || val === 'dark' || val === 'system') {
    setTheme(val as ThemeMode)
  }
}

import { ref, reactive, onMounted, watch } from 'vue'
import { themeMode, resolvedTheme, setTheme, type ThemeMode } from '@/composables/useTheme'
import { extractErrorMessage } from '@/composables/useApiError'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { QuestionFilled } from '@element-plus/icons-vue'
import OpenApiDocsPanel from './OpenApiDocsPanel.vue'
import { getOpenApiAddressConfig, saveOpenApiAddressConfig } from '@/api/openApi'
import {
  getSettings, updateSettings, uploadLogo,
  getLdapSettings, updateLdapSettings, testLdapConnection,
  getPasswordPolicy, updatePasswordPolicy,
  getLoginLockout, updateLoginLockout,
  getLoginDelay, updateLoginDelay,
  getLoginRateLimit, updateLoginRateLimit,
  getSessionTimeout, updateSessionTimeout,
  getApiKeys, createApiKey, deleteApiKey,
  getApiKeyScopeOptions, getApiKeyScopes, updateApiKeyScopes,
  getDataApps, createDataApp, deleteDataApp, testDataAppConnection,
  getLicenseInfo, activateLicense, deactivateLicense,
  getAiSettings, saveAiSettings,
  getAiModelConfigs, createAiModelConfig, updateAiModelConfig,
  deleteAiModelConfig, activateAiModelConfig, testAiModelConfig, testAiModelConnection,
  getAiProviders, getAiProviderModels, fetchAiProviderModels, refreshAiProviderSource,
  getAiKnowledge, uploadAiKnowledge, deleteAiKnowledge, getAiKnowledgeHits,
  getPlugins, uploadPlugin, validatePlugin, deployPlugin, uninstallPlugin, deletePluginFile, restartService,
  getNotifyTargets, createNotifyTarget, updateNotifyTarget, deleteNotifyTarget,
  testWebhookUrl, testNotifyTarget, getWebhookKeyword,
} from '@/api/system'

// ===== 页签状态写入地址栏（?tab=xxx）=====
// 刷新 / 前进后退都能停留在当前页签；地址可收藏分享到具体页签。
// 注意：新增页签时必须同步这里。tabFromQuery() 只接受白名单内的页签名，
// 未登记的页签名会被回落成 'basic'，表现为「点了又弹回基本设置」。
const TAB_NAMES = [
  'basic', 'security', 'ldap', 'api', 'apps', 'engine', 'ai', 'plugins', 'notify', 'license',
] as const
type TabName = (typeof TAB_NAMES)[number]

const route = useRoute()
const router = useRouter()

// 只接受白名单内的页签名，非法值一律回落到「基本设置」，避免手改 URL 出现空白页签
function tabFromQuery(): TabName {
  const q = route.query.tab
  return (TAB_NAMES as readonly string[]).includes(q as string) ? (q as TabName) : 'basic'
}

const activeTab = ref<TabName>(tabFromQuery())
const basicLoading = ref(false)
const ldapLoading = ref(false)
const securityLoading = ref(false)
const apiLoading = ref(false)
const appsLoading = ref(false)
const licenseLoading = ref(false)
const activateLoading = ref(false)
const logoFile = ref<File | null>(null)
const uploadRef = ref()
const currentLogoUrl = ref('')

const basicForm = reactive({
  asset_task_limit: 5,
  classify_task_limit: 5,
  refresh_interval: 60,
  system_name: 'MDCGS',
})

// 安全设置 - 后端返回的是规范化后的生效值（布尔为 true/false，数字为 number）
const securitySaving = ref(false)
const securityForm = reactive({
  min_length: 8, require_uppercase: true, require_lowercase: true,
  require_digit: true, require_special: false, max_age_days: 90,
  lockout_enabled: true, max_attempts: 5, lockout_minutes: 30,
  delay_enabled: true, delay_base_seconds: 2, delay_max_seconds: 30,
  rate_limit_enabled: true, rate_limit_per_ip: 20, rate_limit_window_seconds: 300,
  timeout_minutes: 60,
})

const ldapForm = reactive({ enabled: false, host: '', port: 389, base_dn: '', bind_dn: '', bind_password: '', user_filter: '(uid={username})' })
const apiForm = reactive({ name: '' })
const apiKeys = ref<any[]>([])

// 密钥可调用接口（授权范围）配置
const scopeOptions = ref<any[]>([])
const scopeSelected = ref<string[]>([])
const scopeDialogVisible = ref(false)
const scopeSaving = ref(false)
const scopeKeyId = ref<number | null>(null)

// 开放接口服务地址配置
const addrForm = reactive({ base_url: '', direct_url: '' })
const addrSaving = ref(false)
// 保存地址后强制重建文档面板，使其按新地址重新拉取示例代码
const docsPanelKey = ref(0)
const shownKey = ref('')
const showKeyDialog = ref(false)
const keyInputRef = ref()
const dataApps = ref<any[]>([])
const dataAppForm = reactive({ name: '', app_type: '', endpoint_url: '' })

// 扫描引擎配置
const engineLoading = ref(false)
const engineSaving = ref(false)
const engineForm = reactive({
  rule_threads: 10,
  ai_concurrency: 10,
  ai_batch_size: 20,
  progress_weight_rule: 50,
  progress_weight_ai: 50,
})
const licenseInfo = reactive({
  activated: false,
  machine_code: '',
  start_time: null as string | null,
  end_time: null as string | null,
  remaining_days: null as number | null,
  status: '未激活',
})
const licenseKeyForm = reactive({ license_key: '' })

// ===== 告警对象（告警通知对象） =====
interface NotifyTargetItem {
  id: number
  name: string
  target_type: 'person' | 'webhook'
  email?: string
  phone?: string
  position?: string
  department?: string
  webhook_url?: string
  has_webhook_secret?: boolean
  webhook_protocol?: string
  last_test_ok?: number
  last_test_msg?: string
  last_test_at?: string
  enabled: number
  remark?: string
}

const notifyLoading = ref(false)
const notifyTargets = ref<NotifyTargetItem[]>([])
const notifyKeyword = ref('')
const notifyTypeFilter = ref('')
const notifyFormVisible = ref(false)
const notifySaving = ref(false)
const webhookTesting = ref(false)
const webhookKeyword = ref('MDCGS')
const webhookTestResult = ref<{ success: boolean; detail: string } | null>(null)

const notifyForm = reactive({
  id: null as number | null,
  name: '',
  target_type: 'person' as 'person' | 'webhook',
  email: '',
  phone: '',
  position: '',
  department: '',
  webhook_url: '',
  webhook_secret: '',
  hasWebhookSecret: false,
  webhook_protocol: 'dingtalk',
  enabledBool: true,
  remark: '',
})

function protocolLabel(p?: string): string {
  return ({ dingtalk: '钉钉', wecom: '企业微信', generic: '通用' } as Record<string, string>)[p || ''] || '通用'
}

async function loadWebhookKeyword() {
  try {
    const res = await getWebhookKeyword() as any
    if (res.code === 0 && res.data?.keyword) webhookKeyword.value = res.data.keyword
  } catch {
    /* 取不到就沿用默认值 */
  }
}

async function loadNotifyTargets() {
  notifyLoading.value = true
  try {
    const params: Record<string, any> = {}
    if (notifyKeyword.value) params.keyword = notifyKeyword.value
    if (notifyTypeFilter.value) params.target_type = notifyTypeFilter.value
    const res = await getNotifyTargets(params) as any
    if (res.code === 0) notifyTargets.value = res.data?.items || []
  } catch {
    ElMessage.error('加载告警对象失败')
  } finally {
    notifyLoading.value = false
  }
}

// 表格/按钮共用同一个加载函数
const fetchNotifyTargets = loadNotifyTargets

function openNotifyForm(row?: NotifyTargetItem) {
  webhookTestResult.value = null
  if (row) {
    Object.assign(notifyForm, {
      id: row.id,
      name: row.name,
      target_type: row.target_type,
      email: row.email || '',
      phone: row.phone || '',
      position: row.position || '',
      department: row.department || '',
      webhook_url: row.webhook_url || '',
      // 服务端不再回传密钥明文：留空表示不修改，仅输入新值时才提交
      webhook_secret: '',
      hasWebhookSecret: !!row.has_webhook_secret,
      webhook_protocol: row.webhook_protocol || 'dingtalk',
      enabledBool: !!row.enabled,
      remark: row.remark || '',
    })
  } else {
    Object.assign(notifyForm, {
      id: null, name: '', target_type: 'person',
      email: '', phone: '', position: '', department: '',
      webhook_url: '', webhook_secret: '', hasWebhookSecret: false, webhook_protocol: 'dingtalk', enabledBool: true, remark: '',
    })
  }
  notifyFormVisible.value = true
}

async function handleSaveTarget() {
  if (!notifyForm.name.trim()) {
    ElMessage.error(notifyForm.target_type === 'webhook' ? '请填写名称' : '请填写姓名')
    return
  }
  if (notifyForm.target_type === 'webhook' && !notifyForm.webhook_url.trim()) {
    ElMessage.error('请填写 Webhook 地址')
    return
  }
  notifySaving.value = true
  try {
    const payload = {
      name: notifyForm.name.trim(),
      target_type: notifyForm.target_type,
      email: notifyForm.email || null,
      phone: notifyForm.phone || null,
      position: notifyForm.position || null,
      department: notifyForm.department || null,
      webhook_url: notifyForm.webhook_url || null,
      // 仅在输入了新密钥时才提交；不提交该字段时后端保持原值
      ...(notifyForm.webhook_secret ? { webhook_secret: notifyForm.webhook_secret } : {}),
      webhook_protocol: notifyForm.webhook_protocol,
      enabled: notifyForm.enabledBool ? 1 : 0,
      remark: notifyForm.remark || null,
    }
    const res = notifyForm.id
      ? await updateNotifyTarget(notifyForm.id, payload) as any
      : await createNotifyTarget(payload) as any
    if (res.code === 0) {
      ElMessage.success(res.message || '保存成功')
      notifyFormVisible.value = false
      loadNotifyTargets()
    }
  } catch {
    ElMessage.error('保存失败')
  } finally {
    notifySaving.value = false
  }
}

async function handleTestUnsavedWebhook() {
  if (!notifyForm.webhook_url.trim()) {
    ElMessage.error('请先填写 Webhook 地址')
    return
  }
  webhookTesting.value = true
  webhookTestResult.value = null
  try {
    const res = await testWebhookUrl({
      webhook_url: notifyForm.webhook_url.trim(),
      webhook_secret: notifyForm.webhook_secret || undefined,
      webhook_protocol: notifyForm.webhook_protocol,
    }) as any
    if (res.code === 0) {
      webhookTestResult.value = res.data
    }
  } catch {
    webhookTestResult.value = { success: false, detail: '请求失败' }
  } finally {
    webhookTesting.value = false
  }
}

async function handleTestSavedTarget(row: NotifyTargetItem) {
  try {
    const res = await testNotifyTarget(row.id) as any
    if (res.code === 0) {
      const d = res.data
      if (d.success) ElMessage.success(`测试成功：${d.detail}`)
      else ElMessage.error(`测试失败：${d.detail}`)
    }
  } catch {
    ElMessage.error('测试失败')
  }
}

async function handleDeleteTarget(row: NotifyTargetItem) {
  try {
    await ElMessageBox.confirm(`确定删除「${row.name}」吗？`, '提示', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning',
    })
    const res = await deleteNotifyTarget(row.id) as any
    if (res.code === 0) {
      ElMessage.success('已删除')
      loadNotifyTargets()
    }
  } catch (err: any) {
    if (err === 'cancel') return
    // 被规则引用时后端返回具体提示，已在拦截器里弹出，这里不再重复
  }
}

// ===== 插件管理 =====
const plugins = ref<any[]>([])
const pluginsLoading = ref(false)
const uploadingName = ref('')
const validatingName = ref('')
const deployingName = ref('')
const deletingName = ref('')
const uninstallingName = ref('')
const reUploadingName = ref('')
const instructionsVisible = ref(false)
const instructionsTitle = ref('')
const instructionsData = ref<any>({})
const pluginUploadRefs = ref()
const reUploadInputRefs = ref<Record<string, HTMLInputElement>>({})

// ===== 基本设置 =====
async function fetchSettings() {
  basicLoading.value = true
  try {
    const res = await getSettings()
    if (res.data?.basic) {
      // logo_url 由上传接口独立维护，不能混进基本设置表单，
      // 否则点「保存设置」会把旧 logo 地址写回数据库
      const { logo_url, ...rest } = res.data.basic
      Object.assign(basicForm, rest)
      if (logo_url) {
        currentLogoUrl.value = logo_url
      }
    }
  } finally { basicLoading.value = false }
}

async function saveBasicSettings() {
  // 只提交基本设置表单里的字段，避免污染 logo_url 等独立维护的配置
  const payload = {
    asset_task_limit: basicForm.asset_task_limit,
    classify_task_limit: basicForm.classify_task_limit,
    refresh_interval: basicForm.refresh_interval,
    system_name: (basicForm.system_name || '').trim() || 'MDCGS',
  }
  await updateSettings({ basic: payload })
  basicForm.system_name = payload.system_name
  ElMessage.success('基本设置已保存')
}

// ===== 开放接口服务地址配置 =====
async function fetchAddrConfig() {
  try {
    const cfg = await getOpenApiAddressConfig()
    addrForm.base_url = cfg.base_url
    addrForm.direct_url = cfg.direct_url
  } catch {
    // 读取失败时保持默认值，不影响其他功能
  }
}

async function saveAddrConfig() {
  addrSaving.value = true
  try {
    await saveOpenApiAddressConfig({ base_url: addrForm.base_url, direct_url: addrForm.direct_url })
    docsPanelKey.value += 1
    ElMessage.success('服务地址已保存，接口文档中的示例地址已更新')
  } catch (e: any) {
    ElMessage.error(e?.message || '服务地址保存失败')
  } finally {
    addrSaving.value = false
  }
}

async function resetAddrConfig() {
  addrForm.base_url = ''
  addrForm.direct_url = ''
  await saveAddrConfig()
}

function handleLogoChange(file: any) {
  const raw = file.raw
  if (!raw) return
  const ext = (raw.name || '').split('.').pop()?.toLowerCase() || ''
  const allowed = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico']
  if (!allowed.includes(ext)) {
    ElMessage.error('仅支持 PNG / JPG / GIF / WebP / SVG 格式')
    logoFile.value = null
    return
  }
  if (raw.size > 2 * 1024 * 1024) {
    ElMessage.error('图片不能超过 2MB')
    logoFile.value = null
    return
  }
  logoFile.value = raw
}

async function submitLogo() {
  if (!logoFile.value) { ElMessage.warning('请先选择文件'); return }
  try {
    const res = await uploadLogo(logoFile.value)
    ElMessage.success('LOGO上传成功')
    logoFile.value = null
    if (res?.data?.url) {
      currentLogoUrl.value = `${res.data.url}?t=${Date.now()}`
    }
  } catch { ElMessage.error('上传失败') }
}

// ===== LDAP设置 =====
async function fetchLdapSettings() {
  ldapLoading.value = true
  try {
    const res = await getLdapSettings()
    if (res.data) {
      // 后端返回的是字符串 "true"/"false"，需要转成布尔值
      res.data.enabled = res.data.enabled === 'true'
      Object.assign(ldapForm, res.data)
    }
  } finally { ldapLoading.value = false }
}

async function saveLdapSettings() {
  // 布尔值转成字符串提交给后端
  await updateLdapSettings({
    enabled: String(ldapForm.enabled),
    host: ldapForm.host,
    port: ldapForm.port,
    base_dn: ldapForm.base_dn,
    bind_dn: ldapForm.bind_dn,
    bind_password: ldapForm.bind_password,
    user_filter: ldapForm.user_filter,
  })
  ElMessage.success('LDAP设置已保存')
}

async function testLdap() {
  try {
    const res = await testLdapConnection({ host: ldapForm.host, port: ldapForm.port })
    ElMessage.success((res as any)?.message || 'LDAP连接测试通过')
  } catch (err: any) {
    ElMessage.error(err?.response?.data?.message || err?.message || '连接测试失败')
  }
}

// ===== 安全设置 =====
async function loadSecuritySettings() {
  securityLoading.value = true
  try {
    const [pp, lo, dl, rl, st] = await Promise.all([
      getPasswordPolicy(), getLoginLockout(), getLoginDelay(),
      getLoginRateLimit(), getSessionTimeout(),
    ])
    if (pp.data) {
      securityForm.min_length = Number(pp.data.min_length ?? 8)
      securityForm.require_uppercase = !!pp.data.require_uppercase
      securityForm.require_lowercase = !!pp.data.require_lowercase
      securityForm.require_digit = !!pp.data.require_digit
      securityForm.require_special = !!pp.data.require_special
      securityForm.max_age_days = Number(pp.data.max_age_days ?? 90)
    }
    if (lo.data) {
      securityForm.lockout_enabled = !!lo.data.enabled
      securityForm.max_attempts = Number(lo.data.max_attempts ?? 5)
      securityForm.lockout_minutes = Number(lo.data.lockout_minutes ?? 30)
    }
    if (dl.data) {
      securityForm.delay_enabled = !!dl.data.enabled
      securityForm.delay_base_seconds = Number(dl.data.base_seconds ?? 2)
      securityForm.delay_max_seconds = Number(dl.data.max_seconds ?? 30)
    }
    if (rl.data) {
      securityForm.rate_limit_enabled = !!rl.data.enabled
      securityForm.rate_limit_per_ip = Number(rl.data.per_ip ?? 20)
      securityForm.rate_limit_window_seconds = Number(rl.data.window_seconds ?? 300)
    }
    if (st.data) {
      securityForm.timeout_minutes = Number(st.data.timeout_minutes ?? 60)
    }
  } finally { securityLoading.value = false }
}

async function saveSecuritySettings() {
  securitySaving.value = true
  try {
    await Promise.all([
      updatePasswordPolicy({
        min_length: securityForm.min_length,
        require_uppercase: securityForm.require_uppercase,
        require_lowercase: securityForm.require_lowercase,
        require_digit: securityForm.require_digit,
        require_special: securityForm.require_special,
        max_age_days: securityForm.max_age_days,
      }),
      updateLoginLockout({
        enabled: securityForm.lockout_enabled,
        max_attempts: securityForm.max_attempts,
        lockout_minutes: securityForm.lockout_minutes,
      }),
      updateLoginDelay({
        enabled: securityForm.delay_enabled,
        base_seconds: securityForm.delay_base_seconds,
        max_seconds: securityForm.delay_max_seconds,
      }),
      updateLoginRateLimit({
        enabled: securityForm.rate_limit_enabled,
        per_ip: securityForm.rate_limit_per_ip,
        window_seconds: securityForm.rate_limit_window_seconds,
      }),
      updateSessionTimeout({
        timeout_minutes: securityForm.timeout_minutes,
      }),
    ])
    // 回读数据库中的真实配置，确保界面显示的就是已生效的值
    await loadSecuritySettings()
    ElMessage.success('安全设置已保存并生效')
  } catch (e) {
    ElMessage.error(extractErrorMessage(e, '安全设置保存失败，请重试'))
  } finally {
    securitySaving.value = false
  }
}

// ===== 开放接口 =====
async function loadApiKeys() {
  apiLoading.value = true
  try {
    const res = await getApiKeys()
    apiKeys.value = res.data?.items || []
  } finally { apiLoading.value = false }
}

/** 加载可授权的开放接口清单 */
async function loadScopeOptions() {
  try {
    const res = await getApiKeyScopeOptions()
    scopeOptions.value = res.data || []
  } catch {
    scopeOptions.value = []
  }
}

/** 接口 ID 转接口名称 */
function scopeOptionName(endpointId: string) {
  return scopeOptions.value.find((o) => o.id === endpointId)?.name || endpointId
}

/** 打开密钥的接口授权配置弹窗 */
async function openScopeDialog(row: any) {
  scopeKeyId.value = row.id
  await loadScopeOptions()
  try {
    const res = await getApiKeyScopes(row.id)
    scopeSelected.value = res.data?.endpoints || []
  } catch {
    scopeSelected.value = []
  }
  scopeDialogVisible.value = true
}

/** 保存密钥的接口授权 */
async function saveScope() {
  if (scopeKeyId.value === null) return
  if (!scopeSelected.value.length) {
    ElMessage.warning('请至少勾选一个接口')
    return
  }
  scopeSaving.value = true
  try {
    await updateApiKeyScopes(scopeKeyId.value, scopeSelected.value)
    ElMessage.success('授权接口已更新')
    scopeDialogVisible.value = false
    await loadApiKeys()
  } catch (e: any) {
    ElMessage.error(e?.message || '授权接口保存失败')
  } finally {
    scopeSaving.value = false
  }
}

async function handleCreateApiKey() {
  if (!apiForm.name.trim()) { ElMessage.warning('请输入密钥名称'); return }
  try {
    const res = await createApiKey({ name: apiForm.name })
    const key = (res as any).data?.key
    apiForm.name = ''
    loadApiKeys()
    // 显示弹窗，用 textarea 选中后自动复制
    shownKey.value = key
    showKeyDialog.value = true
  } catch { ElMessage.error('创建失败') }
}

async function handleDeleteApiKey(row: any) {
  try {
    await ElMessageBox.confirm('确定删除该API密钥吗？', '提示', { type: 'warning' })
    await deleteApiKey(row.id)
    ElMessage.success('已删除')
    loadApiKeys()
  } catch {}
}

function copyApiKey() {
  const input = keyInputRef.value
  if (input) {
    input.select()
    input.focus()
  }
  try {
    navigator.clipboard.writeText(shownKey.value)
    ElMessage.success('已复制到剪贴板')
  } catch {
    document.execCommand('copy')
    ElMessage.success('已复制到剪贴板')
  }
}

// ===== 数据安全应用 =====
async function loadDataApps() {
  appsLoading.value = true
  try {
    const res = await getDataApps()
    dataApps.value = res.data?.items || []
  } finally { appsLoading.value = false }
}

// ===== 扫描引擎配置 =====
async function loadEngineSettings() {
  engineLoading.value = true
  try {
    const res = await getSettings({ category: 'scan_engine' })
    const data = res.data?.scan_engine || {}
    engineForm.rule_threads = parseInt(data.rule_threads || '10')
    engineForm.ai_concurrency = parseInt(data.ai_concurrency || '10')
    engineForm.ai_batch_size = parseInt(data.ai_batch_size || '30')
    engineForm.progress_weight_rule = parseInt(data.progress_weight_rule || '50')
    engineForm.progress_weight_ai = parseInt(data.progress_weight_ai || '50')
  } finally { engineLoading.value = false }
}

async function saveEngineSettings() {
  engineSaving.value = true
  try {
    await updateSettings({ scan_engine: { ...engineForm } })
    ElMessage.success('扫描引擎配置已保存')
  } catch (err: any) {
    ElMessage.error(err?.response?.data?.message || err?.message || '保存失败')
  } finally { engineSaving.value = false }
}

async function handleCreateDataApp() {
  if (!dataAppForm.name.trim()) { ElMessage.warning('请输入应用名称'); return }
  try {
    await createDataApp({ ...dataAppForm })
    ElMessage.success('创建成功')
    dataAppForm.name = ''; dataAppForm.app_type = ''; dataAppForm.endpoint_url = ''
    loadDataApps()
  } catch { ElMessage.error('创建失败') }
}

async function handleDeleteDataApp(row: any) {
  try {
    await ElMessageBox.confirm('确定删除该应用吗？', '提示', { type: 'warning' })
    await deleteDataApp(row.id)
    ElMessage.success('已删除')
    loadDataApps()
  } catch {}
}

async function handleTestDataApp(row: any) {
  try {
    const res = await testDataAppConnection(row.id) as any
    ElMessage.success(res?.message || '连接测试通过')
  } catch (err: any) {
    ElMessage.error(err?.response?.data?.message || err?.message || '连接测试失败')
  }
}

// ===== AI模型配置 =====
const aiLoading = ref(false)
const aiConfigs = ref<any[]>([])
const aiEnabled = ref(false)
const onlyTemplateCategories = ref(true)
const classifySourcesList = ref<string[]>(['column_name', 'column_comment'])
const knowledgeBaseEnabled = ref(false)
const showConfigForm = ref(false)
const isEditingConfig = ref(false)
const editingConfigId = ref<number | null>(null)
const configSaving = ref(false)
const testingConfig = ref(false)
const knowledgeLoading = ref(false)
const knowledgeList = ref<any[]>([])
const knowledgeUploadRef = ref()
const knowledgeFile = ref<File | null>(null)

// ===== AI 厂商目录 =====
// 厂商下拉（在线获取，失败时后端返回 LiteLLM 清单兜底）
const aiProviders = ref<any[]>([])
const providersLoading = ref(false)
// 当前选中的厂商编码（与 configForm.provider 的 LiteLLM 前缀不同：多个厂商可能共用 openai 前缀）
const selectedProviderCode = ref('')
// 模型下拉选项
const modelOptions = ref<string[]>([])
const modelsLoading = ref(false)
const fetchingLiveModels = ref(false)
// 手动刷新数据源
const refreshingSource = ref('')
const aiSourceList = ref<any[]>([])
const aiSourceHint = ref('')
// 当前厂商的补充提示（如"该厂商需使用其 OpenAI 兼容地址"）
const selectedProviderHint = ref('')
// 当前厂商实际使用的调用通道（LiteLLM 前缀）
const selectedProviderChannel = ref('')
// 上一次由厂商自动填入的接口地址（用于切到"自定义"时判断是否清空）
const lastAutoApiBase = ref('')

// ===== 厂商目录交互 =====

function formatSourceTime(ts?: number | null) {
  if (!ts) return '未更新'
  const d = new Date(ts * 1000)
  return `更新于 ${d.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}`
}

function buildSourceList(sources: any) {
  const list: any[] = []
  const dev = sources?.models_dev
  if (dev) {
    list.push({
      key: 'models_dev',
      name: 'L1 在线目录 (models.dev)',
      available: !!dev.available,
      item_count: dev.item_count || 0,
      model_count: dev.model_count || 0,
      timeText: formatSourceTime(dev.fetched_at),
    })
  }
  const llm = sources?.litellm
  if (llm) {
    list.push({
      key: 'litellm',
      name: 'L2 LiteLLM 清单',
      available: !!llm.available,
      item_count: llm.item_count || 0,
      model_count: llm.model_count || 0,
      timeText: llm.from_cache ? formatSourceTime(llm.fetched_at) : '随包本地清单',
    })
  }
  aiSourceList.value = list
}

async function loadAiProviders() {
  providersLoading.value = true
  try {
    const res = await getAiProviders() as any
    const data = res?.data || res
    aiProviders.value = data?.providers || []
    buildSourceList(data?.sources)
    const refreshing = (data?.sources?.models_dev?.refreshing) || (data?.sources?.litellm?.refreshing)
    if (refreshing) {
      aiSourceHint.value = '在线目录正在后台更新，稍后自动刷新即可'
    } else if (data?.sources?.models_dev && !data.sources.models_dev.available) {
      aiSourceHint.value = '在线目录暂不可用（外网不可达），已回退 LiteLLM 本地清单，地址与模型可手工填写'
    } else {
      aiSourceHint.value = ''
    }
  } catch (e: any) {
    aiProviders.value = []
    aiSourceHint.value = '厂商清单获取失败，可直接手工填写 Provider / 模型名称 / API地址'
  } finally {
    providersLoading.value = false
  }
}

async function loadProviderModels(code: string) {
  if (!code || code === 'custom') {
    modelOptions.value = []
    return
  }
  modelsLoading.value = true
  try {
    const res = await getAiProviderModels(code) as any
    const data = res?.data || res
    modelOptions.value = data?.models || []
  } catch {
    modelOptions.value = []
  } finally {
    modelsLoading.value = false
  }
}

/** 根据已保存的 provider 值 + 接口地址反查厂商编码（provider 值即厂商 code） */
function resolveProviderCode(provider: string, apiBase: string) {
  if (!provider) return ''
  // 1) 厂商与地址完全一致
  const exact = aiProviders.value.find(p => p.provider === provider && (p.api_base || '') === (apiBase || ''))
  if (exact) return exact.code
  // 2) provider 是通用前缀 openai + 自定义地址（代理/中转）→ 归为"自定义 OpenAI 兼容接口"
  if (provider === 'openai' && apiBase) return 'custom'
  // 3) 只按 provider 值匹配
  const fallback = aiProviders.value.find(p => p.provider === provider)
  return fallback ? fallback.code : provider
}

function handleProviderChange(code: string) {
  const p = aiProviders.value.find(x => x.code === code)
  if (!p) {
    // 手工输入的厂商 code，保持用户输入，不动其它字段
    configForm.provider = code
    modelOptions.value = []
    selectedProviderHint.value = ''
    selectedProviderChannel.value = ''
    return
  }
  // 存的是厂商 code 原样，调用时由后端翻译成 LiteLLM 通道
  configForm.provider = p.provider || p.code
  if (p.code === 'custom') {
    // 切到"自定义"：清掉上一个厂商自动填的地址（手工输入的地址保留）
    if (configForm.api_base && configForm.api_base === lastAutoApiBase.value) {
      configForm.api_base = ''
    }
  } else if (p.api_base) {
    configForm.api_base = p.api_base
  }
  lastAutoApiBase.value = p.api_base || ''
  selectedProviderHint.value = p.hint || ''
  selectedProviderChannel.value = p.channel || ''
  loadProviderModels(code)
}

async function handleFetchLiveModels() {
  if (!configForm.api_base.trim()) {
    ElMessage.warning('请先填写 API 地址')
    return
  }
  if (!configForm.api_key.trim()) {
    ElMessage.warning('请先填写 API Key，厂商接口需要鉴权才能返回模型列表')
    return
  }
  fetchingLiveModels.value = true
  try {
    const res = await fetchAiProviderModels({
      api_base: configForm.api_base,
      api_key: configForm.api_key,
    }) as any
    const data = res?.data || res
    const models: string[] = data?.models || []
    if (!models.length) {
      ElMessage.warning('厂商未返回可用模型')
      return
    }
    modelOptions.value = models
    ElMessage.success(`已获取 ${models.length} 个模型`)
  } catch (err: any) {
    // axios 错误已由响应拦截器统一提示，这里只处理非 axios 异常，避免重复弹窗
    if (!err?.isAxiosError) {
      ElMessage.error(err?.message || '获取模型列表失败')
    }
  } finally {
    fetchingLiveModels.value = false
  }
}

async function handleRefreshSource(source: string) {
  refreshingSource.value = source
  try {
    const res = await refreshAiProviderSource(source) as any
    const data = res?.data || res
    ElMessage.success(
      data?.skipped
        ? (data.message || '已有刷新任务在进行')
        : `刷新完成，共 ${data?.item_count || 0} 个厂商 / ${data?.model_count || 0} 个模型`
    )
    await loadAiProviders()
  } catch (err: any) {
    // axios 错误已由响应拦截器统一提示，这里只处理非 axios 异常，避免重复弹窗
    if (!err?.isAxiosError) {
      ElMessage.error(err?.message || '刷新失败')
    }
  } finally {
    refreshingSource.value = ''
  }
}

// 知识库命中详情
const knowledgeHitDialogVisible = ref(false)
const knowledgeHitDialogTitle = ref('')
const knowledgeHitList = ref<any[]>([])
const knowledgeHitLoading = ref(false)
const knowledgeHitTotal = ref(0)
const knowledgeHitPage = ref(1)
const knowledgeHitPageSize = ref(20)
let knowledgeHitCurrentId = 0

const defaultConfigForm = {
  config_name: '',
  model_name: '',
  provider: '',
  api_base: '',
  api_key: '',
  max_tokens: 0,
  temperature: 0.1,
  top_p: 1.0,
  timeout_seconds: 300,
  batch_size: 50,
  max_retries: 3,
  system_prompt: '',
  user_prompt_template: '',
}

const configForm = reactive({ ...defaultConfigForm })

async function loadAiConfigs() {
  aiLoading.value = true
  try {
    const [settingsRes, configsRes, knowledgeRes] = await Promise.all([
      getAiSettings(),
      getAiModelConfigs(),
      getAiKnowledge(),
    ])
    aiEnabled.value = settingsRes.data?.ai_enabled === 'true'
    onlyTemplateCategories.value = settingsRes.data?.only_template_categories === 'true'
    // 从全局设置读取 classify_sources
    const sources = settingsRes.data?.classify_sources || 'column_name,column_comment'
    classifySourcesList.value = sources.split(',').map((s: string) => s.trim())
    knowledgeBaseEnabled.value = settingsRes.data?.knowledge_base_enabled === 'true'
    aiConfigs.value = configsRes.data || []
    knowledgeList.value = knowledgeRes.data || []
  } catch { /* ignore */ }
  finally { aiLoading.value = false }
}

async function handleAiEnabledChange(val: any) {
  const enabled = val === true || val === 'true'
  try {
    await saveAiSettings({ ai_enabled: String(enabled) })
    ElMessage.success(enabled ? 'AI分类已启用' : 'AI分类已禁用')
  } catch { ElMessage.error('保存失败') }
}

async function handleOnlyTemplateChange(val: any) {
  const enabled = val === true || val === 'true'
  try {
    await saveAiSettings({ only_template_categories: String(enabled) })
    ElMessage.success(enabled ? '已启用仅用模版分类' : '已关闭仅用模版分类')
  } catch { ElMessage.error('保存失败') }
}

async function handleClassifySourcesChange(val: string[]) {
  const sources = (val || ['column_name', 'column_comment']).join(',')
  try {
    await saveAiSettings({ classify_sources: sources })
    ElMessage.success('分类数据来源已更新')
  } catch { ElMessage.error('保存失败') }
}

async function handleKnowledgeBaseChange(val: any) {
  const enabled = val === true || val === 'true'
  try {
    await saveAiSettings({ knowledge_base_enabled: String(enabled) })
    ElMessage.success(enabled ? '知识库已启用，任务时长可能增加' : '知识库已关闭')
  } catch { ElMessage.error('保存失败') }
}

function openCreateConfig() {
  isEditingConfig.value = false
  editingConfigId.value = null
  Object.assign(configForm, defaultConfigForm)
  selectedProviderCode.value = ''
  modelOptions.value = []
  selectedProviderHint.value = ''
  selectedProviderChannel.value = ''
  lastAutoApiBase.value = ''
  showConfigForm.value = true
}

function handleEditConfig(row: any) {
  isEditingConfig.value = true
  editingConfigId.value = row.id
  configForm.config_name = row.config_name
  configForm.model_name = row.model_name
  configForm.provider = row.provider || ''
  configForm.api_base = row.api_base || ''
  configForm.api_key = ''
  configForm.max_tokens = row.max_tokens ?? 0
  configForm.temperature = row.temperature ?? 0.1
  configForm.top_p = row.top_p ?? 1.0
  configForm.timeout_seconds = row.timeout_seconds ?? 300
  configForm.batch_size = row.batch_size ?? 50
  configForm.max_retries = row.max_retries ?? 3
  configForm.system_prompt = row.system_prompt || ''
  configForm.user_prompt_template = row.user_prompt_template || ''
  selectedProviderCode.value = resolveProviderCode(configForm.provider, configForm.api_base)
  modelOptions.value = []
  selectedProviderHint.value = ''
  selectedProviderChannel.value = ''
  lastAutoApiBase.value = ''
  if (selectedProviderCode.value) {
    loadProviderModels(selectedProviderCode.value)
  }
  showConfigForm.value = true
}

async function loadKnowledge() {
  knowledgeLoading.value = true
  try {
    const res = await getAiKnowledge()
    knowledgeList.value = res.data || []
  } catch { knowledgeList.value = [] }
  finally { knowledgeLoading.value = false }
}

async function handleKnowledgeFileChange(file: any) {
  knowledgeFile.value = file.raw
  try {
    const res = await uploadAiKnowledge(file.raw, file.name)
    ElMessage.success((res as any)?.message || '上传成功')
    loadKnowledge()
  } catch (err: any) {
    ElMessage.error(err?.response?.data?.message || err?.message || '上传失败')
  }
}

async function handleDeleteKnowledge(row: any) {
  try {
    await ElMessageBox.confirm(`确定删除"${row.title}"吗？`, '提示', { type: 'warning' })
    await deleteAiKnowledge(row.id)
    ElMessage.success('已删除')
    loadKnowledge()
  } catch {}
}

function formatTime(iso?: string) {
  if (!iso) return '-'
  try {
    const d = new Date(iso)
    return d.toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
  } catch { return iso }
}

async function handleKnowledgeRowClick(row: any) {
  knowledgeHitCurrentId = row.id
  knowledgeHitDialogTitle.value = row.title || row.file_name || '文档'
  knowledgeHitDialogVisible.value = true
  knowledgeHitPage.value = 1
  await loadKnowledgeHits()
}

async function loadKnowledgeHits() {
  if (!knowledgeHitCurrentId) return
  knowledgeHitLoading.value = true
  try {
    const res = await getAiKnowledgeHits(knowledgeHitCurrentId, { page: knowledgeHitPage.value, page_size: knowledgeHitPageSize.value })
    const data = res.data || res
    knowledgeHitList.value = data.items || []
    knowledgeHitTotal.value = data.total || 0
  } catch {
    knowledgeHitList.value = []
    knowledgeHitTotal.value = 0
  } finally { knowledgeHitLoading.value = false }
}

async function handleSaveConfig() {
  if (!configForm.config_name.trim()) { ElMessage.warning('请输入配置名称'); return }
  if (!configForm.model_name.trim()) { ElMessage.warning('请输入模型名称'); return }
  configSaving.value = true
  try {
    const data = { ...configForm }
    if (isEditingConfig.value && editingConfigId.value) {
      await updateAiModelConfig(editingConfigId.value, data)
      ElMessage.success('配置已更新')
    } else {
      await createAiModelConfig(data)
      ElMessage.success('配置已创建')
    }
    showConfigForm.value = false
    await loadAiConfigs()
  } catch (err: any) {
    ElMessage.error(err?.response?.data?.message || err?.message || '保存失败')
  } finally { configSaving.value = false }
}

async function handleTestFormConfig() {
  if (!configForm.model_name.trim()) { ElMessage.warning('请先填写模型名称'); return }
  testingConfig.value = true
  try {
    let result: any
    if (isEditingConfig.value && editingConfigId.value) {
      // 编辑状态下使用后端接口（自动解密已保存的API Key）
      const res = await testAiModelConfig(editingConfigId.value) as any
      result = res.data
    } else {
      // 新建状态下使用前端表单数据
      const data = { ...configForm }
      const res = await testAiModelConnection(data) as any
      result = res.data
    }
    const detail = result?.data_type_name || result?.category_path || JSON.stringify(result)
    ElMessage.success(`连接测试成功！识别结果: ${detail}`)
  } catch (err: any) {
    ElMessage.error(err?.response?.data?.message || err?.message || '连接测试失败')
  } finally { testingConfig.value = false }
}

async function handleDeleteConfig(row: any) {
  try {
    await ElMessageBox.confirm(`确定删除配置"${row.config_name}"吗？`, '提示', { type: 'warning' })
    await deleteAiModelConfig(row.id)
    ElMessage.success('已删除')
    await loadAiConfigs()
  } catch {}
}

async function handleActivateConfig(row: any) {
  try {
    await activateAiModelConfig(row.id)
    ElMessage.success(`已激活配置"${row.config_name}"`)
    await loadAiConfigs()
  } catch (err: any) {
    ElMessage.error(err?.response?.data?.message || err?.message || '激活失败')
  }
}

async function handleTestConfig(row: any) {
  try {
    const res = await testAiModelConfig(row.id) as any
    ElMessage.success(res?.data ? `测试成功: ${JSON.stringify(res.data)}` : '测试通过')
  } catch (err: any) {
    ElMessage.error(err?.response?.data?.message || err?.message || '测试失败')
  }
}

// ===== 插件管理 =====
async function loadPlugins() {
  pluginsLoading.value = true
  try {
    const res = await getPlugins()
    plugins.value = res.data || []
  } catch { plugins.value = [] }
  finally { pluginsLoading.value = false }
}

function handleShowInstructions(row: any) {
  instructionsTitle.value = row.display_name
  instructionsData.value = row.upload_instructions || {}
  instructionsVisible.value = true
}

function setReUploadInputRef(name: string, el: any) {
  if (el) reUploadInputRefs.value[name] = el
}

async function handlePluginFileChange(name: string, file: any) {
  if (uploadingName.value) return
  uploadingName.value = name
  try {
    const raw = file.raw || file
    const res = await uploadPlugin(name, raw) as any
    ElMessage.success(res?.message || '上传成功')
    await loadPlugins()
  } catch (err: any) {
    const msg = err?.response?.data?.message || err?.message || '上传失败'
    ElMessage.error(msg)
  } finally {
    uploadingName.value = ''
  }
}

async function handleValidatePlugin(row: any) {
  if (validatingName.value) return
  validatingName.value = row.name
  try {
    const res = await validatePlugin(row.name) as any
    if (res?.code === 0) {
      ElMessage.success(res?.message || '检测通过')
    } else {
      ElMessage.warning(res?.message || '检测未通过，请参考指引确认文件是否正确')
    }
    await loadPlugins()
  } catch (err: any) {
    const msg = err?.response?.data?.message || err?.message || '检测失败'
    ElMessage.error(msg)
    await loadPlugins()
  } finally {
    validatingName.value = ''
  }
}

async function handleDeployPlugin(row: any) {
  if (deployingName.value) return
  deployingName.value = row.name
  try {
    const res = await deployPlugin(row.name) as any
    ElMessage.success(res?.message || '部署成功')
    await loadPlugins()
    // 如果插件需要重启，询问用户是否立即重启
    if (res?.data?.needs_restart) {
      await ElMessageBox.confirm(
        '该插件部署后需要重启服务才能生效，是否立即重启？',
        '重启确认',
        { confirmButtonText: '立即重启', cancelButtonText: '稍后手动重启', type: 'warning' }
      )
      // 用户确认重启
      await restartService()
      ElMessage.success('服务正在重启，请稍后刷新页面')
    }
  } catch (err: any) {
    ElMessage.error(err?.response?.data?.message || err?.message || '部署失败')
    await loadPlugins()
  } finally {
    deployingName.value = ''
  }
}

async function handleDeletePluginFile(row: any) {
  try {
    await ElMessageBox.confirm(
      `确定删除插件"${row.display_name}"的文件？删除后需要重新上传文件。`,
      '删除确认',
      { confirmButtonText: '确认删除', cancelButtonText: '取消', type: 'warning' }
    )
  } catch { return }

  deletingName.value = row.name
  try {
    const res = await deletePluginFile(row.name) as any
    ElMessage.success(res?.message || '文件已删除')
    await loadPlugins()
  } catch (err: any) {
    ElMessage.error(err?.response?.data?.message || err?.message || '删除失败')
    await loadPlugins()
  } finally {
    deletingName.value = ''
  }
}

async function handleUninstallPlugin(row: any) {
  try {
    await ElMessageBox.confirm(
      `确定卸载插件"${row.display_name}"？将删除已部署的内容，如需使用需重新上传并部署。`,
      '卸载确认',
      { confirmButtonText: '确认卸载', cancelButtonText: '取消', type: 'warning' }
    )
  } catch { return }

  uninstallingName.value = row.name
  try {
    const res = await uninstallPlugin(row.name) as any
    ElMessage.success(res?.message || '卸载成功')
    await loadPlugins()
  } catch (err: any) {
    ElMessage.error(err?.response?.data?.message || err?.message || '卸载失败')
    await loadPlugins()
  } finally {
    uninstallingName.value = ''
  }
}

async function handleReUploadPlugin(row: any) {
  try {
    await ElMessageBox.confirm(
      `重新上传将先卸载"${row.display_name}"并删除旧文件，确认继续？`,
      '重新上传确认',
      { confirmButtonText: '确认', cancelButtonText: '取消', type: 'warning' }
    )
  } catch { return }

  reUploadingName.value = row.name
  try {
    // 1. 如果已部署，先卸载（后端 uninstall 会一并删除上传文件）
    if (row.installed) {
      await uninstallPlugin(row.name)
    } else if (row.file_exists) {
      // 仅删除上传文件
      await deletePluginFile(row.name)
    }
    // 2. 弹出文件选择器
    reUploadingName.value = ''
    const input = reUploadInputRefs.value[row.name]
    if (input) {
      input.value = ''
      input.click()
    }
    return
  } catch (err: any) {
    ElMessage.error(err?.response?.data?.message || err?.message || '操作失败')
    await loadPlugins()
  } finally {
    reUploadingName.value = ''
  }
}

async function handleReUploadFileChange(name: string, event: Event) {
  const target = event.target as HTMLInputElement
  if (!target.files || !target.files.length) return
  const file = target.files[0]
  uploadingName.value = name
  try {
    const res = await uploadPlugin(name, file) as any
    ElMessage.success(res?.message || '上传成功')
    await loadPlugins()
  } catch (err: any) {
    const msg = err?.response?.data?.message || err?.message || '上传失败'
    ElMessage.error(msg)
    await loadPlugins()
  } finally {
    uploadingName.value = ''
  }
}

// ===== 授权管理 =====
async function loadLicenseInfo() {
  licenseLoading.value = true
  try {
    const res = await getLicenseInfo()
    if (res.data) {
      Object.assign(licenseInfo, res.data)
    }
  } catch (err: any) {
    ElMessage.error(err?.message || '获取授权信息失败')
  } finally {
    licenseLoading.value = false
  }
}

async function handleActivateLicense() {
  if (!licenseKeyForm.license_key.trim()) {
    ElMessage.warning('请输入授权码')
    return
  }
  activateLoading.value = true
  try {
    const res = await activateLicense(licenseKeyForm.license_key) as any
    ElMessage.success(res?.message || '授权激活成功')
    licenseKeyForm.license_key = ''
    await loadLicenseInfo()
  } catch (err: any) {
    ElMessage.error(err?.response?.data?.message || err?.message || '授权激活失败')
  } finally {
    activateLoading.value = false
  }
}

async function handleDeactivateLicense() {
  try {
    await ElMessageBox.confirm('确定要注销当前授权吗？', '提示', { type: 'warning' })
    await deactivateLicense()
    ElMessage.success('授权已注销')
    licenseKeyForm.license_key = ''
    await loadLicenseInfo()
  } catch (err: any) {
    if (err !== 'cancel') {
      ElMessage.error(err?.response?.data?.message || err?.message || '注销失败')
    }
  }
}

// 切换标签时按需加载
const tabLoaders: Record<string, () => Promise<void>> = {
  security: loadSecuritySettings,
  api: async () => {
    await fetchAddrConfig()
    await loadApiKeys()
    await loadScopeOptions()
  },
  apps: loadDataApps,
  engine: loadEngineSettings,
  ai: async () => {
    await loadAiConfigs()
    await loadAiProviders()
  },
  license: loadLicenseInfo,
  plugins: loadPlugins,
  notify: async () => {
    await loadWebhookKeyword()
    await loadNotifyTargets()
  },
}

onMounted(async () => {
  await fetchSettings()
  await fetchLdapSettings()
  // 刷新后停留在非「基本设置」页签时，watch 不会触发（初值即目标值），需主动补一次加载
  if (activeTab.value !== 'basic') {
    tabLoaders[activeTab.value]?.()
  }
})

// 页签变化：加载数据 + 同步到地址栏
watch(activeTab, (tab) => {
  tabLoaders[tab]?.()

  const query = { ...route.query }
  if (tab === 'basic') delete query.tab
  else query.tab = tab
  router.replace({ path: route.path, query })
})

// 浏览器前进/后退时同步页签
watch(() => route.query.tab, () => {
  const next = tabFromQuery()
  if (next !== activeTab.value) activeTab.value = next
})
</script>

<style scoped>
.pagination-wrapper {
  display: flex;
  justify-content: center;
  margin-top: 16px;
}

/* ===== AI 厂商目录（数据来源与兜底说明） ===== */
.ai-option-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.ai-form-hint {
  font-size: 12px;
  color: var(--fg-subtle);
  line-height: 1.6;
  margin-top: 4px;
}
/* 模型名称 label 右侧的说明图标 */
.ai-field-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.ai-field-label-icon {
  color: var(--fg-subtle);
  font-size: 14px;
  cursor: help;
}
.ai-field-label-icon:hover {
  color: var(--accent-solid);
}
/* 模型名称说明的浮层内容 */
.ai-model-tip {
  max-width: 380px;
  line-height: 1.7;
  font-size: 12px;
}
.ai-model-tip p {
  margin: 0 0 4px;
}
.ai-model-tip p:last-child {
  margin-bottom: 0;
}
.ai-model-tip-eg {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  opacity: 0.85;
}
.ai-option-api {
  color: var(--fg-subtle);
  font-size: 12px;
}
.ai-source-desc {
  font-size: 12px;
  line-height: 1.7;
  color: var(--fg-subtle);
}
.ai-source-desc p {
  margin: 0 0 6px 0;
}
.ai-source-note {
  color: var(--info-text);
}
.ai-source-status {
  font-size: 12px;
}
.ai-source-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}
.ai-source-name {
  color: var(--fg-default);
}
.ai-source-meta {
  color: var(--fg-subtle);
}
.ai-source-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.logo-preview-wrapper {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}
.logo-preview-img {
  width: 48px;
  height: 48px;
  object-fit: contain;
  border-radius: 8px;
  border: 1px solid var(--border-default);
  padding: 4px;
  background: var(--bg-canvas);
}
.logo-preview-tip {
  font-size: 12px;
  color: var(--fg-subtle);
}

.ai-global-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.ai-toggle-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.ai-toggle-label {
  font-size: 15px;
  font-weight: 500;
}

.ai-toggle-desc {
  font-size: 12px;
  color: var(--info-text);
}

.ai-config-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.ai-toggle-with-desc {
  display: flex;
  align-items: center;
  gap: 12px;
}

.ai-desc-text {
  font-size: 12px;
  color: var(--info-text);
}

.form-item-tip {
  font-size: 12px;
  color: var(--info-text);
  margin-left: 8px;
}
.plugin-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}

/* ─── 告警对象 ─── */
.notify-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.text-muted {
  color: var(--fg-subtle);
}

.form-hint {
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--fg-subtle);
}

.webhook-test-result {
  margin-left: 10px;
  font-size: 12px;
  word-break: break-all;
}

.webhook-test-result.ok {
  color: var(--el-color-success);
}

.webhook-test-result.fail {
  color: var(--el-color-danger);
}

/* ─── 登录失败锁定说明 ─── */
.lockout-tip {
  width: 100%;
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--fg-subtle);
}

/* ─── Webhook 关键字提示 ─── */
.webhook-keyword-box {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  line-height: 1.6;
}

.webhook-keyword-tip {
  flex: 1;
  font-size: 12px;
  color: var(--fg-subtle);
}
</style>
