<template>
	<BaseLayout>
		<template #body>
			<div class="flex flex-col items-center my-7 p-4 gap-7">
				<CheckInPanel />
			</div>
		</template>
	</BaseLayout>
</template>

<script setup>
import CheckInPanel from "@/components/CheckInPanel.vue"
import BaseLayout from "@/components/BaseLayout.vue"
</script>
