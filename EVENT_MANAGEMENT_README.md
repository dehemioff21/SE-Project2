# Event & Activity Management System

## Overview
The Event & Activity Management system allows administrators and teachers to create, manage, and track school events and activities. The system is designed based on the first image reference provided, featuring a clean calendar interface and event creation form.

## Features

### Frontend Features
- **Interactive Calendar**: Monthly view with event indicators
- **Event Creation Form**: Comprehensive form for creating new events
- **Event Types**: Support for academic, sports, cultural, field trips, celebrations, and workshops
- **Responsive Design**: Works on desktop, tablet, and mobile devices
- **Real-time Updates**: Calendar updates immediately after event creation

### Backend Features
- **RESTful API**: Complete CRUD operations for events
- **Event Registration**: Students can register/unregister for events
- **Event Statistics**: Overview of event metrics for administrators
- **Calendar Integration**: API endpoints for calendar data
- **User Permissions**: Role-based access control

## File Structure

### Frontend Files
```
frontend/
├── pages/admin/event-activity-management.html
├── assets/css/event-activity-management.css
└── assets/js/event-activity-management.js
```

### Backend Files
```
backend/
├── models/Event.js
├── routes/events.js
└── src/server.js (updated)
```

## API Endpoints

### Events
- `GET /api/events` - Get all events with filtering
- `GET /api/events/:id` - Get single event
- `POST /api/events` - Create new event
- `PUT /api/events/:id` - Update event
- `DELETE /api/events/:id` - Delete event

### Event Registration
- `POST /api/events/:id/register` - Register for event
- `DELETE /api/events/:id/register` - Unregister from event

### Calendar & Statistics
- `GET /api/events/calendar/:year/:month` - Get events for specific month
- `GET /api/events/stats/overview` - Get event statistics (Admin only)

## Event Types
- **Academic**: Math competitions, science fairs, etc.
- **Sports**: Sports day, tournaments, etc.
- **Cultural**: Cultural festivals, performances, etc.
- **Field Trip**: Educational trips, excursions, etc.
- **Celebration**: School celebrations, holidays, etc.
- **Workshop**: Training sessions, skill development, etc.

## Usage

### Accessing the Event Management Page
1. Navigate to `/event-activity-management` in your browser
2. The page will load with the current month's calendar
3. Use the form to create new events

### Creating an Event
1. Select the event type from the dropdown
2. Enter the activity name (required)
3. Add description and additional information
4. Set the date and time
5. Optionally set duration
6. Click "Save" to create the event

### Calendar Navigation
- Click on any date to select it for event creation
- Use the month selector to navigate between months
- Events are indicated by colored dots on the calendar

## Database Schema

### Event Model
```javascript
{
  type: String (enum: academic, sports, cultural, field-trip, celebration, workshop),
  name: String (required),
  description: String,
  date: Date (required),
  time: String (required, format: HH:MM),
  duration: String,
  additionalInfo: String,
  location: String,
  maxParticipants: Number,
  currentParticipants: Number (default: 0),
  status: String (enum: scheduled, ongoing, completed, cancelled),
  createdBy: ObjectId (ref: User),
  participants: [ObjectId] (ref: User),
  attachments: [Object],
  reminders: [Object]
}
```

## Styling
The UI follows the design from the first image reference:
- Clean white cards with rounded corners
- Orange header for the event form
- Calendar with highlighted event dates
- Responsive grid layout
- Modern form styling with focus states

## Browser Compatibility
- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## Dependencies
### Frontend
- Font Awesome 6.0.0 (icons)
- Google Fonts (Poppins)

### Backend
- Express.js
- Mongoose
- JWT authentication
- CORS support

## Future Enhancements
- Event notifications and reminders
- File attachments for events
- Event templates
- Recurring events
- Event analytics and reporting
- Integration with external calendar systems
- Mobile app support

## Support
For issues or questions regarding the Event Management system, please contact the development team.
