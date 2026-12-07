<template>
	<ion-page>
		<ion-content :fullscreen="true">
			<div class="flex flex-col h-full w-full">
				<div class="w-full h-full bg-white sm:w-96 flex flex-col">
					<header class="flex flex-row bg-white shadow-sm py-4 px-3 items-center sticky top-0 z-[1000]">
						<Button variant="ghost" class="!ps-0 hover:bg-white" @click="router.replace({ name: 'Home' })">
							<FeatherIcon name="chevron-left" class="h-5 w-5" />
						</Button>
						<h2 class="text-xl font-semibold text-gray-900">{{ __("Badge Punch") }}</h2>
					</header>

					<div class="grow overflow-y-auto p-4 flex flex-col gap-4">
						<LoadingIndicator v-if="status.loading && !status.data" class="w-6 h-6 mx-auto mt-10 text-gray-500" />

						<template v-else-if="done">
							<div class="flex flex-col items-center gap-2 mt-10 text-center">
								<FeatherIcon name="check-circle" class="h-12 w-12 text-green-600" />
								<div class="text-xl font-bold text-gray-900">
									{{ done.log_type === "IN" ? __("{0} punched in", [done.employee_name]) : __("{0} punched out", [done.employee_name]) }}
								</div>
								<div class="text-gray-600">{{ dayjs(done.time).format("h:mm a, ddd D MMM") }}</div>
							</div>
						</template>

						<template v-else-if="status.data">
							<div class="text-lg font-bold text-gray-900">
								{{ status.data.employee_name || __("Unknown badge") }}
							</div>
							<div class="text-3xl font-bold text-gray-900">{{ dayjs().format("h:mm a") }}</div>
							<div v-if="status.data.problem" class="rounded bg-red-50 text-red-700 p-3 text-sm">
								{{ status.data.problem }}
							</div>
							<template v-else>
								<label class="flex flex-col gap-1.5 text-sm text-gray-700">
									{{ isOut ? __("What did you work on today? (optional)") : __("Note (optional)") }}
									<textarea
										v-model="note"
										rows="4"
										class="rounded border border-gray-300 p-2 text-base"
									></textarea>
								</label>
							</template>
						</template>

						<ErrorMessage :message="error" />
					</div>

					<div
						v-if="status.data && !status.data.problem && !done"
						class="px-4 pt-4 pb-4 standalone:pb-safe-bottom sm:w-96 bg-white sticky bottom-0 w-full drop-shadow-xl z-40 border-t rounded-t-lg"
					>
						<Button
							class="w-full rounded py-6 text-lg !bg-[#e2ae52] !text-[#2e2e36] hover:!bg-[#d89c36] font-semibold"
							variant="solid"
							:loading="punch.loading"
							@click="submit"
						>
							{{ isOut ? __("Punch Out") : __("Punch In") }}
						</Button>
					</div>
					<div v-else-if="done" class="px-4 pb-6">
						<Button class="w-full rounded py-5 text-base" @click="router.replace({ name: 'Home' })">
							{{ __("Done") }}
						</Button>
					</div>
				</div>
			</div>
		</ion-content>
	</ion-page>
</template>

<script setup>
import { IonPage, IonContent } from "@ionic/vue"
import { useRouter } from "vue-router"
import { Button, ErrorMessage, FeatherIcon, LoadingIndicator, createResource } from "frappe-ui"
import { computed, inject, ref } from "vue"
import { pendingBadge } from "@/data/badge"

const __ = inject("$translate")
const dayjs = inject("$dayjs")
const router = useRouter()

const code = pendingBadge.value
pendingBadge.value = ""
if (!code) router.replace({ name: "Home" })
const note = ref("")
const error = ref("")
const done = ref(null)

const status = createResource({
	url: "novapro_timeclock.api.badge_status",
	params: { code },
	auto: !!code,
	onError(e) {
		error.value = e.messages?.join("\n") || __("Couldn't reach the time clock.")
	},
})

const isOut = computed(() => status.data?.next_log_type === "OUT")

const punch = createResource({
	url: "novapro_timeclock.api.badge_punch",
	onSuccess(data) {
		done.value = data
	},
	onError(e) {
		error.value = e.messages?.join("\n") || __("Punch failed.")
	},
})

function submit() {
	error.value = ""
	punch.submit({ code, note: note.value })
}
</script>
