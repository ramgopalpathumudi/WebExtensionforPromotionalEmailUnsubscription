chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    if (request.action === 'storeEmailAddress') {
        //store the email address received from the content script
        const { emailAddress } = request;
        chrome.storage.local.set({ 'emailAddress': emailAddress }, function() {
            if (chrome.runtime.lastError) {
                sendResponse({ success: false, error: chrome.runtime.lastError.message });
            } else {
                sendResponse({ success: true });
            }
        });
        
        return true;
    }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'moveToTrash') {
        moveEmails(request.query)
            .then(() => sendResponse({ success: true }))
            .catch(error => sendResponse({ error: error.message }));
        return true; // Keep the message channel open for sendResponse
    }
});
//function to move gmail category promotions to trashs
async function moveEmails(query) {
    try {
        const token = await new Promise((resolve, reject) => {
            chrome.identity.getAuthToken({ interactive: true }, token => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                } else {
                    resolve(token);
                }
            });
        });

        const headers = new Headers();
        headers.append('Authorization', `Bearer ${token}`);
        headers.append('Content-Type', 'application/json');

        const response = await fetch(`https://www.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(query)}`, { headers });
        if (!response.ok) {
            throw new Error(`Error fetching messages: ${response.statusText}`);
        }

        const data = await response.json();
        const messages = data.messages || [];

        await Promise.all(messages.map(async message => {
            const messageId = message.id;
            const trashResponse = await fetch(`https://www.googleapis.com/gmail/v1/users/me/messages/${messageId}/trash`, {
                method: 'POST',
                headers: headers
            });
            if (!trashResponse.ok) {
                console.error(`Error moving message ${messageId} to trash: ${trashResponse.statusText}`);
            } else {
                console.log(`Message ${messageId} moved to trash`);
            }
        }));
    } catch (error) {
        throw new Error(`Error moving messages to trash: ${error.message}`);
    }
}





