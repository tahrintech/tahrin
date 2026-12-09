import { emailDomainCanReceiveMail } from './email-domain-validation.js';
import { getNeonClient } from './neon-client.js';

document.addEventListener('DOMContentLoaded', function () {
    var form = document.getElementById('contactForm');
    if (!form) return;

    var submitButton = form.querySelector('button[type="submit"]');
    var status = document.getElementById('contactFormStatus');
    var modalElement = document.getElementById('thankYouModal');
    var thankModal = new bootstrap.Modal(modalElement);

    function showError(message) {
        status.textContent = message;
        status.className = 'alert mb-0 alert-danger';
    }

    form.addEventListener('submit', async function (event) {
        event.preventDefault();

        var formData = new FormData(form);
        var payload = {
            name: String(formData.get('name') || '').trim(),
            email: String(formData.get('email') || '').trim(),
            subject: String(formData.get('subject') || '').trim(),
            message: String(formData.get('message') || '').trim()
        };

        submitButton.disabled = true;
        submitButton.textContent = 'Checking email...';
        status.className = 'alert d-none mb-0';
        var checkingEmail = true;

        try {
            var domainCanReceiveMail = await emailDomainCanReceiveMail(payload.email);
            checkingEmail = false;
            if (!domainCanReceiveMail) {
                showError('This email domain does not appear to accept email. Please check the address.');
                return;
            }

            submitButton.textContent = 'Sending...';
            var result = await getNeonClient().from('contact_messages').insert(payload);
            if (result.error) throw result.error;

            form.reset();
            thankModal.show();
        } catch (error) {
            console.error('Contact message could not be saved.', error);
            showError(checkingEmail
                ? 'We could not verify this email domain right now. Please try again.'
                : 'We could not submit your message. Check the Neon Data API setup and try again.');
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = 'Send Message';
        }
    });
});
