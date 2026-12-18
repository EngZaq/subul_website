;(() => {
  if (!('serviceWorker' in navigator)) return

  const updateCheckInterval = 30 * 60 * 1000
  const initialValues = new Map()
  let updatePending = false
  let reloadStarted = false
  let lastUpdateCheck = Number.NEGATIVE_INFINITY
  let hasController = Boolean(navigator.serviceWorker.controller)

  function isEditableControl(target) {
    return target instanceof HTMLInputElement ||
      target instanceof HTMLSelectElement ||
      target instanceof HTMLTextAreaElement
  }

  function snapshot(control) {
    if (control instanceof HTMLInputElement) {
      if (control.type === 'checkbox' || control.type === 'radio') return `${control.checked}:${control.value}`
      if (control.type === 'file') {
        return Array.from(control.files ?? [], (file) => `${file.name}:${file.size}:${file.lastModified}`).join('|')
      }
    }
    if (control instanceof HTMLSelectElement && control.multiple) {
      return Array.from(control.selectedOptions, (option) => option.value).join('|')
    }
    return control.value
  }

  function hasUnsavedChanges() {
    const active = document.activeElement
    if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) return true

    for (const [control, initial] of initialValues) {
      if (!document.contains(control)) {
        initialValues.delete(control)
        continue
      }
      if (initial === null || snapshot(control) !== initial) return true
    }
    return false
  }

  function reloadOnce() {
    if (reloadStarted) return
    reloadStarted = true
    window.location.reload()
  }

  function showUpdateNotice() {
    if (updatePending) return
    updatePending = true
    document.documentElement.dataset.swUpdateAvailable = 'true'
    window.dispatchEvent(new Event('subul:sw-update-available'))
  }

  document.addEventListener('focusin', (event) => {
    if (isEditableControl(event.target) && !initialValues.has(event.target)) {
      initialValues.set(event.target, snapshot(event.target))
    }
  }, true)

  const markUntrackedEdit = (event) => {
    if (isEditableControl(event.target) && !initialValues.has(event.target)) {
      initialValues.set(event.target, null)
    }
  }
  document.addEventListener('input', markUntrackedEdit, true)
  document.addEventListener('change', markUntrackedEdit, true)
  document.addEventListener('reset', (event) => {
    const form = event.target
    if (!(form instanceof HTMLFormElement)) return
    window.setTimeout(() => {
      for (const control of form.elements) {
        if (isEditableControl(control) && initialValues.has(control)) {
          initialValues.set(control, snapshot(control))
        }
      }
    })
  }, true)

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hasController) {
      hasController = Boolean(navigator.serviceWorker.controller)
      return
    }
    if (reloadStarted || updatePending) return
    if (hasUnsavedChanges()) showUpdateNotice()
    else reloadOnce()
  })

  window.addEventListener('subul:reload-for-update', reloadOnce)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return
    const now = Date.now()
    if (now - lastUpdateCheck < updateCheckInterval) return
    lastUpdateCheck = now
    void navigator.serviceWorker.getRegistration()
      .then((registration) => registration?.update())
      .catch((error) => {
        console.error('Could not check for service worker updates.', error)
      })
  })
})()
