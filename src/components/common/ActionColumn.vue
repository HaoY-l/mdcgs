<template>
  <div class="action-column">
    <template v-for="(action, index) in actions" :key="index">
      <el-divider v-if="index > 0" direction="vertical" />
      <!-- 置灰时用 el-tooltip 提示原因（disabled 的按钮不触发 hover，需外层 span 承接） -->
      <el-tooltip v-if="action.disabled && action.disabledTip" :content="action.disabledTip" placement="top">
        <span class="action-item-wrap">
          <el-button
            :type="action.type || 'primary'"
            link
            size="small"
            disabled
            :loading="action.loading"
            @click.stop="action.click"
          >
            {{ action.label }}
          </el-button>
        </span>
      </el-tooltip>
      <el-button
        v-else
        :type="action.type || 'primary'"
        link
        size="small"
        :disabled="action.disabled"
        :loading="action.loading"
        @click.stop="action.click"
      >
        {{ action.label }}
      </el-button>
    </template>
  </div>
</template>

<script setup lang="ts">
interface ActionItem {
  label: string
  click: () => void
  type?: 'primary' | 'success' | 'warning' | 'danger' | 'info'
  disabled?: boolean
  /** 置灰原因提示（disabled 为 true 时展示） */
  disabledTip?: string
  loading?: boolean
}

defineProps<{
  actions: ActionItem[]
}>()
</script>

<style scoped>
.action-column {
  display: flex;
  align-items: center;
  white-space: nowrap;
}

/* 分隔线统一不占外边距：
   不能依赖 .el-button + .el-divider 相邻兄弟选择器，
   因为置灰按钮会被 el-tooltip 的 span 包住，导致分隔线不再紧邻按钮、
   选择器失效后分隔线恢复默认 margin，视觉上多出空隙 */
.action-column .el-divider {
  height: 14px;
  margin: 0;
}

.action-item-wrap {
  display: inline-flex;
  align-items: center;
}
</style>
