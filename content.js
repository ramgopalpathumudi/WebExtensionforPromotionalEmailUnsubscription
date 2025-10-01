
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    // To Check if the message is to store an email address
    if (request.action === 'storeEmailAddress') {
        const emailAddress = request.emailAddress;

        chrome.storage.local.set({ 'storedEmailAddress': emailAddress }, function() {
            sendResponse({ success: true });
        });
        return true;
    }
});
