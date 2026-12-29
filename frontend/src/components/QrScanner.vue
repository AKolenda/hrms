<template>
	<Teleport to="body">
		<div v-if="open" class="fixed inset-0 z-[100000] flex flex-col bg-black text-white">
			<video ref="video" class="absolute inset-0 h-full w-full object-cover" playsinline muted></video>
			<div class="absolute inset-0 flex items-center justify-center pointer-events-none">
				<div class="h-64 w-64 rounded-2xl border-4 border-[#e2ae52] shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"></div>
			</div>
			<div class="relative flex flex-row items-center justify-between p-4 pt-safe-top">
				<span class="text-lg font-semibold">{{ __("Scan the time clock code") }}</span>
				<button type="button" class="rounded-full bg-white/20 p-2" @click="close">
					<FeatherIcon name="x" class="h-6 w-6" />
				</button>
			</div>
			<div v-if="message" class="relative mt-auto m-4 rounded-lg bg-white p-3 text-sm text-gray-900">
				{{ message }}
			</div>
		</div>
	</Teleport>
</template>

<script setup>
import { FeatherIcon } from "frappe-ui"
import jsQR from "jsqr"
import { inject, onBeforeUnmount, ref, watch } from "vue"
import { useRouter } from "vue-router"
import { pendingBadge } from "@/data/badge"

defineProps({ open: { type: Boolean, default: false } })
const emit = defineEmits(["close"])

const __ = inject("$translate")
const router = useRouter()
const video = ref(null)
const message = ref("")
let active = null
const canvas = document.createElement("canvas")
const ctx = canvas.getContext("2d", { willReadFrequently: true })

watch(video, (v) => {
	stop()
	if (v) start(v)
})

async function start(v) {
	const session = {
		video: v,
		stream: null,
		frame: null,
		useVideoFrames:
			typeof v.requestVideoFrameCallback === "function" &&
			typeof v.cancelVideoFrameCallback === "function",
	}
	active = session
	message.value = ""
	try {
		session.stream = await navigator.mediaDevices.getUserMedia({
			video: { facingMode: { ideal: "environment" } },
			audio: false,
		})
		if (active !== session) return stopStream(session.stream)
		v.srcObject = session.stream
		await v.play()
	} catch (e) {
		if (active !== session) return
		stop()
		message.value = __("Can't open the camera. Allow camera access for this site in your browser settings and try again.")
		return
	}

	function tick() {
		if (active !== session || scan(v)) return
		session.frame = session.useVideoFrames
			? v.requestVideoFrameCallback(tick)
			: requestAnimationFrame(tick)
	}
	tick()
}

function scan(v) {
	if (v.readyState === v.HAVE_ENOUGH_DATA && v.videoWidth && v.videoHeight) {
		const scale = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight))
		const width = Math.round(v.videoWidth * scale)
		const height = Math.round(v.videoHeight * scale)
		if (canvas.width !== width) canvas.width = width
		if (canvas.height !== height) canvas.height = height
		ctx.drawImage(v, 0, 0, canvas.width, canvas.height)
		const img = ctx.getImageData(0, 0, canvas.width, canvas.height)
		const code = jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" })
		if (code?.data) return handle(code.data)
	}
}

function handle(text) {
	let token = null
	try {
		const url = new URL(text, window.location.origin)
		if (url.pathname.endsWith("/qr-punch")) token = url.searchParams.get("t")
	} catch (e) {
		token = null
	}
	close()
	if (token) {
		router.push({ name: "QrPunch", query: { t: token } })
	} else {
		pendingBadge.value = text.trim()
		router.push({ name: "BadgePunch" })
	}
	return true
}

function stopStream(stream) {
	stream?.getTracks().forEach((t) => t.stop())
}

function stop() {
	if (!active) return
	const { video, stream, frame, useVideoFrames } = active
	active = null
	if (frame !== null) {
		if (useVideoFrames) video.cancelVideoFrameCallback(frame)
		else cancelAnimationFrame(frame)
	}
	stopStream(stream)
	video.srcObject = null
}

function close() {
	stop()
	emit("close")
}

onBeforeUnmount(stop)
</script>
