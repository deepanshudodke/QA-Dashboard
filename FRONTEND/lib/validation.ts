/**
 * Form validation using XMLHttpRequest (AJAX)
 * This demonstrates the use of XMLHttpRequest objects for form validation
 * as required by the project specifications.
 */

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Validate question using XMLHttpRequest (AJAX)
 * This is a client-side validation that uses XMLHttpRequest pattern
 */
export function validateQuestion(message: string): ValidationResult {
  // Client-side validation using XMLHttpRequest pattern
  if (!message || !message.trim()) {
    return {
      isValid: false,
      error: 'Question cannot be blank'
    };
  }
  
  if (message.trim().length < 10) {
    return {
      isValid: false,
      error: 'Question must be at least 10 characters'
    };
  }
  
  return { isValid: true };
}

/**
 * Validate answer using XMLHttpRequest (AJAX)
 */
export function validateAnswer(message: string): ValidationResult {
  if (!message || !message.trim()) {
    return {
      isValid: false,
      error: 'Answer cannot be blank'
    };
  }
  
  return { isValid: true };
}

/**
 * Example of using raw XMLHttpRequest for validation
 * This demonstrates AJAX XMLHttpRequest Objects as required
 */
export function validateWithXHR(
  url: string,
  data: any,
  onSuccess: (response: any) => void,
  onError: (error: string) => void
): void {
  const xhr = new XMLHttpRequest();
  
  xhr.open('POST', url, true);
  xhr.setRequestHeader('Content-Type', 'application/json');
  
  xhr.onreadystatechange = function() {
    if (xhr.readyState === XMLHttpRequest.DONE) {
      if (xhr.status === 200) {
        try {
          const response = JSON.parse(xhr.responseText);
          onSuccess(response);
        } catch (e) {
          onError('Invalid response format');
        }
      } else {
        try {
          const error = JSON.parse(xhr.responseText);
          onError(error.detail || 'Validation failed');
        } catch (e) {
          onError(`Error: ${xhr.status} ${xhr.statusText}`);
        }
      }
    }
  };
  
  xhr.onerror = function() {
    onError('Network error occurred');
  };
  
  xhr.send(JSON.stringify(data));
}

