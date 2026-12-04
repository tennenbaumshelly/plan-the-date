// Shared RSVP preview component — shows editable message body + fixed Quick Reply buttons
export default function RsvpPreview({ messageText, imageUrl }) {
  return (
    <div dir="rtl">
      <div className="bg-white rounded-lg p-3 border text-sm text-gray-800 leading-relaxed whitespace-pre-wrap mb-2">
        {messageText || '...'}
      </div>
      <div className="flex gap-2">
        <div className="flex-1 text-center bg-blue-50 border border-blue-300 text-blue-700 rounded-lg py-2 text-sm font-medium">
          מגיע.ה ✅
        </div>
        <div className="flex-1 text-center bg-gray-100 border border-gray-300 text-gray-600 rounded-lg py-2 text-sm font-medium">
          לא מגיע.ה ❌
        </div>
      </div>
      {imageUrl && <img src={imageUrl} className="mt-2 w-full max-h-36 object-cover rounded-lg" alt="preview" />}
      <p className="text-xs text-blue-600 mt-2 bg-blue-50 rounded px-2 py-1">
        📲 הודעה אינטראקטיבית עם כפתורי Quick Reply — הכפתורים קבועים ואינם ניתנים לעריכה
      </p>
    </div>
  );
}