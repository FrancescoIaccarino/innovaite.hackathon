# INNOVAITE Application System

This system handles hackathon application submissions with both persistent storage and email notifications.

## Features

1. **Form Submission** - Collects participant information including:
   - Personal details (name, email, phone)
   - Academic information (degree program, year of study)
   - Professional profiles (LinkedIn, GitHub)
   - Team preferences
   - Track preferences
   - Motivation statement
   - CV upload (PDF)

2. **Persistent Storage** - All applications are stored in Netlify Blobs under the `innovaite-applications` store

3. **Email Notifications** - Sends email notifications with application details (optional, requires configuration)

## Functions

### `submit-application.mts`
Handles application submissions via POST requests.

**Endpoint:** `/.netlify/functions/submit-application`

**Storage:**
- Application data: Stored as JSON with key `app_{timestamp}_{random}`
- CV files: Stored as binary blobs with key `cv_{applicationId}`
- Index: Maintains `applications-index` for quick listing

### `get-applications.mts`
Retrieves all submitted applications.

**Endpoint:** `/.netlify/functions/get-applications`

**Formats:**
- JSON: `/.netlify/functions/get-applications` (default)
- CSV: `/.netlify/functions/get-applications?format=csv`

## Setup

### Required Environment Variables (Optional Email Notifications)

If you want to receive email notifications for each submission, set these environment variables in your Netlify site:

1. `GMAIL_USER` - Your Gmail address (e.g., `your-email@gmail.com`)
2. `GMAIL_APP_PASSWORD` - Gmail App Password (NOT your regular password)

**To create a Gmail App Password:**
1. Go to your Google Account settings
2. Enable 2-Factor Authentication if not already enabled
3. Go to Security → 2-Step Verification → App passwords
4. Generate a new app password for "Mail"
5. Copy the 16-character password and add it to Netlify environment variables

**Note:** Email functionality is optional. Applications will still be stored in Netlify Blobs even if email configuration is missing.

## Usage

### Accessing Stored Applications

**Option 1: Download as CSV**
Navigate to: `https://your-site.netlify.app/.netlify/functions/get-applications?format=csv`

This will download all applications as a CSV file that can be opened in Excel, Google Sheets, or any spreadsheet application.

**Option 2: View as JSON**
Navigate to: `https://your-site.netlify.app/.netlify/functions/get-applications`

This returns all applications in JSON format for programmatic access.

### Accessing Individual CV Files

CV files are stored in Netlify Blobs and can be retrieved programmatically using the Netlify Blobs API with the key `cv_{applicationId}`.

## Data Structure

Each stored application includes:
```json
{
  "id": "app_1234567890_abc123",
  "timestamp": "2025-01-15T10:30:00.000Z",
  "fullName": "John Doe",
  "email": "john.doe@university.edu",
  "phone": "+39 123 456 7890",
  "degreeProgram": "BAI",
  "yearOfStudy": "2nd",
  "linkedIn": "https://linkedin.com/in/johndoe",
  "github": "https://github.com/johndoe",
  "hasTeam": false,
  "wantTeamAssignment": true,
  "teamMembers": "",
  "firstTrack": "tech",
  "secondTrack": "entrepreneurial",
  "motivation": "I'm passionate about...",
  "cvFileName": "John_Doe_CV.pdf"
}
```

## Security Notes

- All submissions are validated on the frontend
- File uploads are limited to PDF format
- Environment variables are used for sensitive credentials
- Applications are stored in a private Netlify Blobs store
- Only POST requests are accepted for submissions
- Only GET requests are accepted for retrieving data

## Local Development

To test locally:

```bash
npm install
netlify dev
```

The form will be available at `http://localhost:8888` and functions will work with local Netlify Blobs emulation.
