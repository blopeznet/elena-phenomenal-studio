import { useLabelStore } from './useLabelStore'

const CHUNK_SIZE = 128
const CHUNK_DELAY_MS = 22

let bleDevice = null
let writeCharacteristic = null

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function isWebBluetoothSupported() {
  return typeof navigator !== 'undefined' && Boolean(navigator.bluetooth)
}

export function usePhomemo() {
  const { state } = useLabelStore()

  async function connect() {
    state.lastError = ''

    if (!isWebBluetoothSupported()) {
      state.lastError = 'err.noBle'
      return false
    }

    try {
      state.bleStatus = 'connecting'
      bleDevice = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: [
          '0000ff00-0000-1000-8000-00805f9b34fb',
          '0000ae30-0000-1000-8000-00805f9b34fb',
          'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
        ],
      })

      bleDevice.addEventListener('gattserverdisconnected', () => {
        state.bleStatus = 'disconnected'
        writeCharacteristic = null
      })

      const server = await bleDevice.gatt.connect()
      const services = await server.getPrimaryServices()

      let found = null
      for (const service of services) {
        const chars = await service.getCharacteristics()
        found = chars.find(
          (c) => c.properties.writeWithoutResponse || c.properties.write
        )
        if (found) break
      }

      if (!found) {
        throw new Error('err.noChannel')
      }

      writeCharacteristic = found
      state.deviceName = bleDevice.name || 'Phomemo'
      state.bleStatus = 'connected'
      return true
    } catch (err) {
      state.bleStatus = 'disconnected'
      state.lastError = err?.message || 'err.connect'
      return false
    }
  }

  function disconnect() {
    if (bleDevice?.gatt?.connected) {
      bleDevice.gatt.disconnect()
    }
    writeCharacteristic = null
    state.bleStatus = 'disconnected'
  }

  function buildRasterPayload({ width, height, bytesPerRow, raster, feedLines = 4 }) {
    const xL = bytesPerRow & 0xff
    const xH = (bytesPerRow >> 8) & 0xff
    const yL = height & 0xff
    const yH = (height >> 8) & 0xff

    const initCmd = [0x1b, 0x40]
    const gsHeader = [0x1d, 0x76, 0x30, 0x00, xL, xH, yL, yH]
    const feedCmd = [0x1b, 0x64, Math.min(Math.max(feedLines, 1), 12)]

    const payload = new Uint8Array(
      initCmd.length + gsHeader.length + raster.length + feedCmd.length
    )

    let offset = 0
    payload.set(initCmd, offset); offset += initCmd.length
    payload.set(gsHeader, offset); offset += gsHeader.length
    payload.set(raster, offset); offset += raster.length
    payload.set(feedCmd, offset)

    return { payload, width }
  }

  async function writePayload(payload) {
    if (!writeCharacteristic) {
      throw new Error('err.notConnected')
    }

    for (let i = 0; i < payload.length; i += CHUNK_SIZE) {
      const slice = payload.slice(i, i + CHUNK_SIZE)
      if (writeCharacteristic.properties.writeWithoutResponse) {
        await writeCharacteristic.writeValueWithoutResponse(slice)
      } else {
        await writeCharacteristic.writeValue(slice)
      }
      await wait(CHUNK_DELAY_MS)
    }
  }

  async function printRasterBuffer(buffer, feedLines = 4) {
    state.lastError = ''
    const { payload } = buildRasterPayload({
      ...buffer,
      feedLines,
    })

    const job = {
      id: `ble-${Date.now()}`,
      status: 'printing',
      attempts: 1,
    }
    state.queue.push(job)

    try {
      await writePayload(payload)
      job.status = 'done'
      return true
    } catch (err) {
      job.status = 'error'
      state.lastError = err?.message || 'err.send'
      return false
    }
  }

  return {
    isWebBluetoothSupported,
    connect,
    disconnect,
    printRasterBuffer,
  }
}