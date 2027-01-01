// i18n/locales/en.js

const en = {
  "authErrors": {
    "unknown_error": {
      "short": "Unknown error occurred",
      "long": "An unknown error occurred. Please try again later."
    },
    "email_password_missing": {
      "short": "Missing credentials",
      "long": "Please provide both email and password to continue."
    },
    "googleEmail_email_password_type_missing": {
      "short": "Missing credentials",
      "long": "Please provide the Google email, email, password and type to continue."
    },
    "email_password_signature_missing": {
      "short": "Missing credentials",
      "long": "Please provide the email, password, and signature to continue."
    },
    "invalid_credentials": {
      "short": "Invalid credentials",
      "long": "The email or password you entered is incorrect. Please try again."
    },
    "password_requirements_false": {
      "short": "Invalid password",
      "long": "Your password must include at least one uppercase letter, one lowercase letter, one number, one special character, and be at least 8 characters long."
    },
    "user_already_exists": {
      "short": "Email already registered",
      "long": "An account with this email already exists. Please try signing in instead."
    },
    "user_already_exists_linked": {
      "short": "Email already linked",
      "long": "This email is already linked to an existing account. Please sign in instead."
    },
    "user_already_exists_link_google": {
      "short": "Link with Google",
      "long": "This email is already registered. You can link your Google account by signing in with your password first."
    },
    "user_not_found": {
      "short": "User not found",
      "long": "We couldn't find an account with this email. Please sign up first."
    },
    "email_signature_missing": {
      "short": "Invalid verification",
      "long": "Email verification failed due to missing signature. Please try again."
    },
    "invalid_type": {
      "short": "Invalid provider",
      "long": "The authentication provider type is not supported. Please use a valid provider."
    },
    "email_missing": {
      "short": "Email required",
      "long": "Please provide an email address to continue with authentication."
    }
  },
  "emailTemplates": {
    "passwordReset": {
      "subject": "Reset your Cloud Storage password",
      "title": "Reset Password",
      "paragraphs": ["Use the button below to choose a new password for your cloud storage account."],
      "note": "This link expires in one hour. If you didn't request this, you can ignore this email.",
      "text": "Use this link to reset your password. It expires in one hour:\n\n{resetUrl}\n\nIf you did not request a password reset, you can ignore this email.",
      "buttonLabel": "Reset Password",
      "linkPrompt": "Button not working? Copy this link into your browser:"
    },
    "accountDisabled": {
      "subject": "Your Cloud Storage account has been disabled",
      "title": "Account Disabled",
      "paragraphs": ["An administrator has disabled access to your Cloud Storage account."],
      "note": "If you believe this is a mistake, please contact the administrator.",
      "text": "An administrator has disabled access to your Cloud Storage account. If you believe this is a mistake, please contact the administrator."
    },
    "accountEnabled": {
      "subject": "Your Cloud Storage account has been enabled",
      "title": "Account Enabled",
      "paragraphs": ["An administrator has restored access to your Cloud Storage account. You can sign in again."],
      "note": "If you did not expect this change, please contact the administrator.",
      "text": "An administrator has restored access to your Cloud Storage account. You can sign in again. If you did not expect this change, please contact the administrator."
    },
    "accountDeletionScheduled": {
      "subject": "Your Cloud Storage account deletion is scheduled",
      "title": "Account Deletion Scheduled",
      "paragraphsWithCancel": ["Your account deletion request has been received. Your account and stored data are scheduled to be permanently deleted on {date}.", "You can cancel this request before that date using the button below."],
      "paragraphsWithoutCancel": ["Your account deletion request has been received. Your account and stored data are scheduled to be permanently deleted on {date}.", "To cancel this request before that date, contact the administrator."],
      "note": "If you did not request this, cancel the deletion and contact the administrator.",
      "textWithCancel": "Your account deletion request has been received. Your account and stored data are scheduled to be permanently deleted on {date}.\n\nYou can cancel this request before that date using the link below.\n\n{cancelUrl}\n\nIf you did not request this, cancel the deletion and contact the administrator.",
      "textWithoutCancel": "Your account deletion request has been received. Your account and stored data are scheduled to be permanently deleted on {date}.\n\nTo cancel this request before that date, contact the administrator.\n\nIf you did not request this, contact the administrator.",
      "buttonLabel": "Cancel Deletion",
      "linkPrompt": "Button not working? Open this link to review or cancel deletion:"
    },
    "deletionCancelled": {
      "subject": "Your Cloud Storage account deletion was cancelled",
      "title": "Deletion Cancelled",
      "paragraphs": ["Your request to delete your account has been cancelled. Your account and stored data remain available."],
      "note": "If you did not cancel this request, please contact the administrator.",
      "text": "Your request to delete your account has been cancelled. Your account and stored data remain available.\n\nSign in to your account:\n{loginUrl}\n\nIf you did not cancel this request, please contact the administrator.",
      "buttonLabel": "Log In",
      "linkPrompt": "Button not working? Open this link to sign in:"
    },
    "accountRemoved": {
      "subject": "Your Cloud Storage account has been permanently deleted",
      "title": "Account Permanently Deleted",
      "paragraphs": ["An administrator has permanently deleted your Cloud Storage account and its stored data. This action cannot be undone."],
      "note": "If you believe this is a mistake, please contact the administrator.",
      "text": "An administrator has permanently deleted your Cloud Storage account and its stored data. This action cannot be undone. If you believe this is a mistake, please contact the administrator."
    },
    "autoUpdateCompleted": {
      "subject": "Cloud Storage was automatically updated to {version}",
      "title": "Cloud Updated",
      "paragraphs": ["Cloud Storage was automatically updated to release {version}.", "Release published: {publishedAt}. Update completed: {updatedAt}. Dependencies were installed with {packageManager}."],
      "note": "The application restarted automatically after active file transfers and a 20-minute cooldown.",
      "text": "Cloud Storage was automatically updated to release {version}.\n\nRelease: {releaseUrl}\nPublished: {publishedAt}\nUpdate completed: {updatedAt}\nDependencies installed with: {packageManager}\n\nThe application restarted automatically after active file transfers and a 20-minute cooldown."
    },
    "autoUpdateFailed": {
      "subject": "Cloud Storage update to {version} failed",
      "title": "Cloud Update Failed",
      "paragraphs": ["The automatic update to release {version} did not complete successfully.", "Failure details: {message}"],
      "note": "Cloud attempted to restore the previous version. Check the server logs to confirm recovery.",
      "text": "The automatic update to release {version} did not complete successfully.\n\nFailure details: {message}\nFailed at: {failedAt}\n\nCloud attempted to restore the previous version. Check the server logs to confirm recovery."
    }
  },
  "Search": "Search",
  "Settings": "Settings",
  "Edit Gravatar": "Edit Gravatar",
  "Admin Panel": "Admin Panel",
  "Logout": "Logout",
  "Language": "Language",
  "Default Language": "Default Language",
  "Choose the default language for visitors and new user profiles. Existing user language choices remain unchanged.": "Choose the default language for visitors and new user profiles. Existing user language choices remain unchanged.",
  "English (UK)": "English (UK)",
  "Default language updated": "Default language updated",
  "Failed to update default language": "Failed to update default language",
  "Choose the language used throughout the app.": "Choose the language used throughout the app.",
  "English": "English",
  "Polish": "Polish",
  "Settings saved successfully": "Settings saved successfully",
  "Failed to save settings": "Failed to save settings",
  "Error saving settings": "Error saving settings",
  "You have unsaved changes": "You have unsaved changes",
  "Reset": "Reset",
  "Save Changes": "Save Changes",
  "Profile": "Profile",
  "Security": "Security",
  "Sessions": "Sessions",
  "Appearance": "Appearance",
  "View & Display": "View & Display",
  "Performance": "Performance",
  "Danger Zone": "Danger Zone",
  "User Profile": "User Profile",
  "Manage your profile picture via Gravatar": "Manage your profile picture via Gravatar",
  "Theme": "Theme",
  "Choose the theme used throughout the app.": "Choose the theme used throughout the app.",
  "Light": "Light",
  "Dark": "Dark",
  "High Contrast": "High Contrast",
  "System": "System",
  "Passkeys": "Passkeys",
  "Use a device passkey to sign in without a password.": "Use a device passkey to sign in without a password.",
  "Name this passkey": "Name this passkey",
  "Choose a name you will recognize later.": "Choose a name you will recognize later.",
  "Laptop, phone, or security key": "Laptop, phone, or security key",
  "Adding...": "Adding...",
  "Add passkey": "Add passkey",
  "Remove": "Remove",
  "Connected Providers": "Connected Providers",
  "Link another provider so you have another way to sign in.": "Link another provider so you have another way to sign in.",
  "Connected": "Connected",
  "Not connected": "Not connected",
  "Unlink": "Unlink",
  "Link": "Link",
  "Session Tokens": "Session Tokens",
  "View and revoke active browser sessions for your account": "View and revoke active browser sessions for your account",
  "Loading...": "Loading...",
  "Refresh": "Refresh",
  "Clear Revoked Tokens": "Clear Revoked Tokens",
  "Clearing...": "Clearing...",
  "Revoke Every Device": "Revoke Every Device",
  "Revoking...": "Revoking...",
  "No active session tokens found.": "No active session tokens found.",
  "Last used:": "Last used:",
  "This Device": "This Device",
  "Revoke": "Revoke",
  "Default View": "Default View",
  "Choose your preferred view for file lists": "Choose your preferred view for file lists",
  "Menu Navigation Style": "Menu Navigation Style",
  "Choose whether menus use the slide animation or keep a static icon sidebar": "Choose whether menus use the slide animation or keep a static icon sidebar",
  "Slide-away navigation": "Slide-away navigation",
  "Static icon sidebar": "Static icon sidebar",
  "Default Sort": "Default Sort",
  "Choose how files are sorted by default": "Choose how files are sorted by default",
  "Image Quality": "Image Quality",
  "Quality for viewing images in the file viewer": "Quality for viewing images in the file viewer",
  "Upload Quality": "Upload Quality",
  "Quality for uploaded files (affects file size)": "Quality for uploaded files (affects file size)",
  "Thumbnail Resolution": "Thumbnail Resolution",
  "Resolution for thumbnail previews (affects loading speed)": "Resolution for thumbnail previews (affects loading speed)",
  "Bin": "Bin",
  "Move deleted files to the hidden bin before permanent deletion": "Move deleted files to the hidden bin before permanent deletion",
  "Move deleted files to bin": "Move deleted files to bin",
  "Keep deleted files for": "Keep deleted files for",
  "days": "days",
  "Export Data": "Export Data",
  "Download a copy of all your files and database entries": "Download a copy of all your files and database entries",
  "Download My Data": "Download My Data",
  "Delete Account": "Delete Account",
  "Disable your account for 30 days, then permanently delete all data": "Disable your account for 30 days, then permanently delete all data",
  "Delete My Account": "Delete My Account",
  "Forgot Password": "Forgot Password",
  "Enter your account email and we'll send you a reset link.": "Enter your account email and we'll send you a reset link.",
  "Email": "Email",
  "Sending...": "Sending...",
  "Send Reset Link": "Send Reset Link",
  "Back to login": "Back to login",
  "Login": "Login",
  "Login into your cloud storage account": "Login into your cloud storage account",
  "Password": "Password",
  "or": "or",
  "Log In": "Log In",
  "Forgot your password?": "Forgot your password?",
  "Don't have an account yet? Sign Up": "Don't have an account yet? Sign Up",
  "Signup": "Signup",
  "Create Admin Account": "Create Admin Account",
  "Set up the first administrator account for Cloud Storage": "Set up the first administrator account for Cloud Storage",
  "Make an account for your cloud storage": "Make an account for your cloud storage",
  "Sign up has been disabled by an administrator.": "Sign up has been disabled by an administrator.",
  "Repeat Password": "Repeat Password",
  "Uppercase letter": "Uppercase letter",
  "Lowercase letter": "Lowercase letter",
  "Number": "Number",
  "Special character": "Special character",
  "8 characters": "8 characters",
  "Match passwords": "Match passwords",
  "Sign Up": "Sign Up",
  "Already have an account? Log In": "Already have an account? Log In",
  "Reset Password": "Reset Password",
  "Choose a new password for your cloud storage account": "Choose a new password for your cloud storage account",
  "Saving...": "Saving...",
  "Password does not meet all requirements.": "Password does not meet all requirements.",
  "Passwords do not match.": "Passwords do not match.",
  "Unable to reset your password.": "Unable to reset your password.",
  "Your password has been updated. You can now log in.": "Your password has been updated. You can now log in."
  , "Toggle navigation": "Toggle navigation"
  , "Unable to send a password reset email.": "Unable to send a password reset email."
  , "Toggle Password Visibility": "Toggle Password Visibility"
  , "Toggle Repeat Password Visibility": "Toggle Repeat Password Visibility"
  , "Passkey name": "Passkey name"
  , "Passkey": "Passkey"
  , "Web Session": "Web Session"
  , "Extra Large Icons": "Extra Large Icons"
  , "Large Icons": "Large Icons"
  , "Medium Icons": "Medium Icons"
  , "Small Icons": "Small Icons"
  , "Date Modified": "Date Modified"
  , "Date modified": "Date modified"
  , "Best Quality": "Best Quality"
  , "Medium Quality": "Medium Quality"
  , "Low Quality": "Low Quality"
  , "Private Disk": "Private Disk"
  , "Shared": "Shared"
  , "Collapse folder": "Collapse folder"
  , "Expand folder": "Expand folder"
  , "Confirm Action": "Confirm Action"
  , "Are you sure?": "Are you sure?"
  , "Confirm": "Confirm"
  , "Cancel": "Cancel"
  , "Working...": "Working..."
  , "Toggle Favourites": "Toggle Favourites"
  , "Remove from Favourites": "Remove from Favourites"
  , "Add to Favourites": "Add to Favourites"
  , "Move to Bin": "Move to Bin"
  , "Delete": "Delete"
  , "New": "New"
  , "Upload": "Upload"
  , "Download": "Download"
  , "Rename": "Rename"
  , "Share": "Share"
  , "Sort": "Sort"
  , "View": "View"
  , "More": "More"
  , "Folder": "Folder"
  , "File": "File"
  , "Text Document": "Text Document"
  , "File folder": "File folder"
  , "Image": "Image"
  , "Video": "Video"
  , "Audio": "Audio"
  , "Raw Image": "Raw Image"
  , "PDF Document": "PDF Document"
  , "Word Document": "Word Document"
  , "Excel Spreadsheet": "Excel Spreadsheet"
  , "PowerPoint": "PowerPoint"
  , "Rich Text Document": "Rich Text Document"
  , "JavaScript": "JavaScript"
  , "React JSX": "React JSX"
  , "TypeScript": "TypeScript"
  , "TypeScript JSX": "TypeScript JSX"
  , "HTML Document": "HTML Document"
  , "CSS Stylesheet": "CSS Stylesheet"
  , "SCSS Stylesheet": "SCSS Stylesheet"
  , "Sass Stylesheet": "Sass Stylesheet"
  , "Python": "Python"
  , "Java": "Java"
  , "C Source": "C Source"
  , "C++ Source": "C++ Source"
  , "Header File": "Header File"
  , "C# Source": "C# Source"
  , "PHP": "PHP"
  , "Ruby": "Ruby"
  , "Go Source": "Go Source"
  , "Rust Source": "Rust Source"
  , "Swift Source": "Swift Source"
  , "SQL Script": "SQL Script"
  , "ZIP Archive": "ZIP Archive"
  , "RAR Archive": "RAR Archive"
  , "7-Zip Archive": "7-Zip Archive"
  , "TAR Archive": "TAR Archive"
  , "Gzip Archive": "Gzip Archive"
  , "JSON File": "JSON File"
  , "XML File": "XML File"
  , "YAML File": "YAML File"
  , "TOML File": "TOML File"
  , "Configuration File": "Configuration File"
  , "Document": "Document"
  , "Code": "Code"
  , "Archive": "Archive"
  , "Executable": "Executable"
  , "Other": "Other"
  , "Unknown": "Unknown"
  , "Upload Files": "Upload Files"
  , "Upload Folder": "Upload Folder"
  , "Upload via QR Code": "Upload via QR Code"
  , "Download via QR Code": "Download via QR Code"
  , "Favorite": "Favorite"
  , "Properties": "Properties"
  , "Unfavorite": "Unfavorite"
  , "Folder created": "Folder created"
  , "File created": "File created"
  , "High (1920x1080)": "High (1920x1080)"
  , "Medium (1280x720)": "Medium (1280x720)"
  , "Low (854x480)": "Low (854x480)"
  , "The bin is empty.": "The bin is empty."
  , "Delete all": "Delete all"
  , "Preview": "Preview"
  , "Restore": "Restore"
  , "Delete forever": "Delete forever"
  , "Empty Bin": "Empty Bin"
  , "Private Storage": "Private Storage"
  , "This Disk": "This Disk"
  , "Name": "Name"
  , "Type": "Type"
  , "Size": "Size"
  , "List": "List"
  , "Details": "Details"
  , "Tiles": "Tiles"
  , "Settings reset to saved values": "Settings reset to saved values"
  , "Your profile picture is managed through": "Your profile picture is managed through"
  , "Edit Profile on Gravatar": "Edit Profile on Gravatar"
  , "Deleting...": "Deleting..."
  , "Disable Account": "Disable Account"
  , "Your account will be disabled for 30 days. After that, all your data will be permanently deleted. You can cancel the deletion anytime within those 30 days.": "Your account will be disabled for 30 days. After that, all your data will be permanently deleted. You can cancel the deletion anytime within those 30 days."
  , "You can cancel deletion from the account-disabled page while the 30-day window is still active.": "You can cancel deletion from the account-disabled page while the 30-day window is still active."
  , "Enter your password to confirm:": "Enter your password to confirm:"
  , "Your password": "Your password"
  , "Export Your Data": "Export Your Data"
  , "Select what data you would like to export:": "Select what data you would like to export:"
  , "All Cloud Stored Files": "All Cloud Stored Files"
  , "All your files and folders from cloud storage": "All your files and folders from cloud storage"
  , "Database Entries": "Database Entries"
  , "User info, settings, and metadata (password removed for security)": "User info, settings, and metadata (password removed for security)"
  , "Everything": "Everything"
  , "All files and database entries combined": "All files and database entries combined"
  , "Exporting...": "Exporting..."
  , "Download Export": "Download Export"
  , "Favourites": "Favourites"
  , "View All": "View All"
  , "No favourites yet": "No favourites yet"
  , "Star files and folders to see them here": "Star files and folders to see them here"
  , "All storage": "All storage"
  , "Main Storage": "Main Storage"
  , "Secure folder": "Secure folder"
  , "Shared with you": "Shared with you"
  , "Options": "Options"
  , "Unselect All": "Unselect All"
  , "Select All": "Select All"
  , "Sort By": "Sort By"
  , "File Size": "File Size"
  , "Modified Date": "Modified Date"
  , "File Type": "File Type"
  , "New folder": "New folder"
  , "Enter new folder name": "Enter new folder name"
  , "Create folder": "Create folder"
  , "Shared views": "Shared views"
  , "Shared (to you)": "Shared (to you)"
  , "Shared (by you)": "Shared (by you)"
  , "Shared Access": "Shared Access"
  , "For you": "For you"
  , "By you": "By you"
  , "Access": "Access"
  , "Enter passcode": "Enter passcode"
  , "Shared folders": "Shared folders"
  , "No shared folders yet.": "No shared folders yet."
  , "All folders": "All folders"
  , "Shared by you": "Shared by you"
  , "Failed to load": "Failed to load"
  , "is locked": "is locked"
  , "Unable to unlock": "Unable to unlock"
  , "created": "created"
  , "unlocked": "unlocked"
  , "Unlock": "Unlock"
  , "Set up": "Set up"
  , "Enter your unlock": "Enter your unlock"
  , "to view this private folder": "to view this private folder"
  , "Choose how you want to protect your private folder": "Choose how you want to protect your private folder"
  , "Unlock method": "Unlock method"
  , "PIN": "PIN"
  , "Password": "Password"
  , "Method": "Method"
  , "Create": "Create"
  , "is empty": "is empty"
  , "All shares": "All shares"
  , "Select a share to view or download files.": "Select a share to view or download files."
  , "This share is passcode protected.": "This share is passcode protected."
  , "Unlock share": "Unlock share"
  , "Remove me from this share": "Remove me from this share"
  , "Download all": "Download all"
  , "This folder is empty.": "This folder is empty."
  , "Select a shared folder.": "Select a shared folder."
  , "Share a folder": "Share a folder"
  , "Folder path": "Folder path"
  , "Share name": "Share name"
  , "User emails": "User emails"
  , "Share folder": "Share folder"
  , "Deleted": "Deleted"
  , "Original location": "Original location"
  , "Permanently delete all": "Permanently delete all"
  , "items": "items"
  , "in the Bin": "in the Bin"
  , "This cannot be undone.": "This cannot be undone."
  , "Permanently delete": "Permanently delete"
  , "Expires": "Expires"
  , "No expiration": "No expiration"
  , "items selected": "items selected"
  , "General": "General"
  , "multiple": "multiple"
  , "types": "types"
  , "Extension": "Extension"
  , "Location": "Location"
  , "Size": "Size"
  , "bytes": "bytes"
  , "Dates": "Dates"
  , "Created": "Created"
  , "Modified": "Modified"
  , "Accessed": "Accessed"
  , "varies": "varies"
  , "Folder Details": "Folder Details"
  , "item": "item"
  , "Contains Subfolders": "Contains Subfolders"
  , "Yes": "Yes"
  , "No": "No"
  , "Total Size": "Total Size"
  , "Last Activity": "Last Activity"
  , "Permissions": "Permissions"
  , "Technical Details": "Technical Details"
  , "Encoding": "Encoding"
  , "MIME Type": "MIME Type"
  , "GPS Coordinates": "GPS Coordinates"
  , "Altitude": "Altitude"
  , "meters": "meters"
  , "Camera Information": "Camera Information"
  , "Camera Make": "Camera Make"
  , "Camera Model": "Camera Model"
  , "Date Taken": "Date Taken"
  , "Lens": "Lens"
  , "Camera Settings": "Camera Settings"
  , "Software": "Software"
  , "Image Details": "Image Details"
  , "Dimensions": "Dimensions"
  , "pixels": "pixels"
  , "ISO": "ISO"
  , "Aperture": "Aperture"
  , "Shutter Speed": "Shutter Speed"
  , "Flash": "Flash"
  , "White Balance": "White Balance"
  , "Orientation": "Orientation"
  , "Color Space": "Color Space"
  , "Device Information": "Device Information"
  , "Manufacturer": "Manufacturer"
  , "Device Model": "Device Model"
  , "OS Version": "OS Version"
  , "App Version": "App Version"
  , "Selection Summary": "Selection Summary"
  , "File Types": "File Types"
  , "Folders": "Folders"
  , "Files": "Files"
  , "Today": "Today"
  , "Yesterday": "Yesterday"
  , "days ago": "days ago"
  , "months ago": "months ago"
  , "years ago": "years ago"
  , "Create New Item": "Create New Item"
  , "Close": "Close"
  , "New text document": "New text document"
  , "Illegal characters hint": "Illegal: \\\\ / : * ? \" < > | — duplicates ignored (case-insensitive)"
  , "Text": "Text"
  , "Name required": "Name required"
  , "Name contains illegal characters": "Name contains illegal characters"
  , "Name cannot contain ..": "Name cannot contain .."
  , "An item with that name already exists": "An item with that name already exists"
  , "Name too long": "Name too long"
  , "Creation failed": "Creation failed"
  , "Unexpected error": "Unexpected error"
  , "New file": "New file"
  , "Share Options": "Share Options"
  , "Append to Existing Share": "Append to Existing Share"
  , "Share Folder Access": "Share Folder Access"
  , "Create a new share and configure access options.": "Create a new share and configure access options."
  , "Append to existing share": "Append to existing share"
  , "No active shares available": "No active shares available"
  , "Add selected items to an existing share": "Add selected items to an existing share"
  , "Grant selected folders to specific users.": "Grant selected folders to specific users."
  , "Share Name": "Share Name"
  , "User Emails": "User Emails"
  , "Add account emails to grant access to this folder.": "Add account emails to grant access to this folder."
  , "Remove email": "Remove email"
  , "Add email": "Add email"
  , "Target Share": "Target Share"
  , "Target share": "Target share"
  , "No shares available": "No shares available"
  , "Allowed Emails": "Allowed Emails"
  , "No email restrictions added. Use + to add one.": "No email restrictions added. Use + to add one."
  , "Password / Passcode (optional)": "Password / Passcode (optional)"
  , "Leave blank for no passcode": "Leave blank for no passcode"
  , "Duration": "Duration"
  , "Never (until canceled)": "Never (until canceled)"
  , "Hours": "Hours"
  , "Days": "Days"
  , "Weeks": "Weeks"
  , "Items in this share": "Items in this share"
  , "Appending...": "Appending..."
  , "Creating...": "Creating..."
  , "Append": "Append"
  , "Back": "Back"
  , "There aren't any active shares.": "There aren't any active shares."
  , "item(s)": "item(s)"
  , "Edit": "Edit"
  , "Copy Link": "Copy Link"
  , "Cancel Share": "Cancel Share"
  , "Select a share to see files and settings.": "Select a share to see files and settings."
  , "Set New Passcode": "Set New Passcode"
  , "Leave blank to keep current": "Leave blank to keep current"
  , "Remove passcode protection": "Remove passcode protection"
  , "Save": "Save"
  , "Login required": "Login required:"
  , "Passcode protected": "Passcode protected:"
  , "Allowed users": "Allowed users"
  , "Anyone with link": "Anyone with link"
  , "Copy Share Link": "Copy Share Link"
  , "Shared Items": "Shared Items"
  , "Show location of file": "Show location of file"
  , "Remove file from sharing": "Remove file from sharing"
  , "Access Logs": "Access Logs"
  , "Clear Logs": "Clear Logs"
  , "Show max 10": "Show max 10"
  , "Show max 50": "Show max 50"
  , "Show max 100": "Show max 100"
  , "Show max custom": "Show max custom"
  , "No log entries yet.": "No log entries yet."
  , "Leave share": "Leave share"
  , "Are you sure you want to leave": "Are you sure you want to leave"
  , "this share": "this share"
  , "You will lose access to its contents.": "You will lose access to its contents."
  , "Remove shared folder": "Remove shared folder"
  , "Leave shared folder": "Leave shared folder"
  , "Remove": "Remove"
  , "this shared folder": "this shared folder"
  , "from shared access": "from shared access"
  , "Other members will lose access, but the folder and its contents will remain.": "Other members will lose access, but the folder and its contents will remain."
  , "Remove share": "Remove share"
  , "Delete item": "Delete item"
  , "Delete selected items": "Delete selected items"
  , "selected items": "selected items"
  , "Remove Account": "Remove Account"
  , "this user": "this user"
  , "and all of their files": "and all of their files"
  , "Remove Share Link": "Remove Share Link"
  , "this share link": "this share link"
  , "Anyone using the link will lose access.": "Anyone using the link will lose access."
  , "Revoke Shared Access": "Revoke Shared Access"
  , "All members will lose access.": "All members will lose access."
  , "Revoke Access": "Revoke Access"
  , "Delete File": "Delete File"
  , "Are you sure you want to delete": "Are you sure you want to delete"
  , "This action cannot be undone.": "This action cannot be undone."
  , "Item": "Item"
  , "Items": "Items"
  , "Add Favourites": "Add Favourites"
  , "Add": "Add"
  , "to favourites": "to favourites"
  , "Remove Favourites": "Remove Favourites"
  , "from favourites": "from favourites"
  , "Manage Users": "Manage Users"
  , "Manage Share Links": "Manage Share Links"
  , "Shared Access Folders": "Shared Access Folders"
  , "Email Configuration": "Email Configuration"
  , "Return To Admin": "Return To Admin"
  , "Create User": "Create User"
  , "Registration": "Registration"
  , "Control whether anyone can create accounts on their own.": "Control whether anyone can create accounts on their own."
  , "Allow public sign up": "Allow public sign up"
  , "Automatic Updates": "Automatic Updates"
  , "Check official Cloud GitHub releases automatically. Updates wait for active file transfers, then allow a 20-minute cooldown before restarting.": "Check official Cloud GitHub releases automatically. Updates wait for active file transfers, then allow a 20-minute cooldown before restarting."
  , "Enable automatic updates": "Enable automatic updates"
  , "Check for updates every (days)": "Check for updates every (days)"
  , "Save Update Interval": "Save Update Interval"
  , "Check for updates": "Check for updates"
  , "Checking for updates...": "Checking for updates..."
  , "Cloud is up to date": "Cloud is up to date"
  , "Update found. It will install after active transfers and the cooldown.": "Update found. It will install after active transfers and the cooldown."
  , "An update is available, but automatic updates are disabled.": "An update is available, but automatic updates are disabled."
  , "An automatic update is already in progress": "An automatic update is already in progress"
  , "Failed to check for updates": "Failed to check for updates"
  , "Automatic update setting saved": "Automatic update setting saved"
  , "Failed to save automatic update settings": "Failed to save automatic update settings"
  , "Update interval must be between 1 and 365 days": "Update interval must be between 1 and 365 days"
  , "Authentication Providers": "Authentication Providers"
  , "Configure Google, GitHub, and Discord sign-in.": "Configure Google, GitHub, and Discord sign-in."
  , "Email": "Email"
  , "Configure SMTP delivery for password reset messages.": "Configure SMTP delivery for password reset messages."
  , "Disabled providers are removed from login and sign-up and blocked from starting OAuth.": "Disabled providers are removed from login and sign-up and blocked from starting OAuth."
  , "Enable auth": "Enable auth"
  , "Client ID": "Client ID"
  , "Client Secret": "Client Secret"
  , "Configured": "Configured"
  , "Not configured": "Not configured"
  , "Client secrets are write-only. Leave a secret blank to keep the current value.": "Client secrets are write-only. Leave a secret blank to keep the current value."
  , "Save OAuth Credentials": "Save OAuth Credentials"
  , "SMTP Email Delivery": "SMTP Email Delivery"
  , "Configure the mail server used to send emails related to Cloud Storage.": "Configure the mail server used to send emails related to Cloud Storage."
  , "SMTP Host": "SMTP Host"
  , "SMTP Port": "SMTP Port"
  , "SMTP Username": "SMTP Username"
  , "SMTP Password": "SMTP Password"
  , "From Address": "From Address"
  , "Use secure SMTP (TLS)": "Use secure SMTP (TLS)"
  , "The SMTP password is write-only. Leave it blank to keep the current value.": "The SMTP password is write-only. Leave it blank to keep the current value."
  , "Save Email Settings": "Save Email Settings"
  , "Temporary password": "Temporary password"
  , "Loading users...": "Loading users..."
  , "No users found.": "No users found."
  , "Select a user to manage.": "Select a user to manage."
  , "Provider": "Provider"
  , "Connected Providers": "Connected Providers"
  , "Remove OAuth Login": "Remove OAuth Login"
  , "Removing this login will prevent the user from signing in with this provider.": "Removing this login will prevent the user from signing in with this provider."
  , "OAuth login removed": "OAuth login removed"
  , "Failed to remove OAuth login": "Failed to remove OAuth login"
  , "Passkeys": "Passkeys"
  , "No passkeys registered.": "No passkeys registered."
  , "Remove Passkey": "Remove Passkey"
  , "Remove this user's passkey? They will no longer be able to use it to sign in.": "Remove this user's passkey? They will no longer be able to use it to sign in."
  , "Passkey removed": "Passkey removed"
  , "Failed to remove passkey": "Failed to remove passkey"
  , "Account Access": "Account Access"
  , "Remove Admin": "Remove Admin"
  , "Make Admin": "Make Admin"
  , "Enable Account": "Enable Account"
  , "Disable Account": "Disable Account"
  , "User Settings": "User Settings"
  , "Device": "Device"
  , "Default view": "Default view"
  , "Default sort": "Default sort"
  , "Thumbnail resolution": "Thumbnail resolution"
  , "Save Settings": "Save Settings"
  , "Reset Password": "Reset Password"
  , "New Password": "New Password"
  , "Updating...": "Updating..."
  , "Update Password": "Update Password"
  , "User Files": "User Files"
  , "Opening...": "Opening..."
  , "View Files As This User": "View Files As This User"
  , "Loading share links...": "Loading share links..."
  , "There aren't any active shares.": "There aren't any active shares."
  , "item(s)": "item(s)"
  , "Copy Link": "Copy Link"
  , "Cancel Share": "Cancel Share"
  , "Select a share to see files and settings.": "Select a share to see files and settings."
  , "Share Name": "Share Name"
  , "Require login": "Require login"
  , "Add email": "Add email"
  , "Set New Passcode": "Set New Passcode"
  , "Leave blank to keep current": "Leave blank to keep current"
  , "Remove passcode protection": "Remove passcode protection"
  , "Share Duration": "Share Duration"
  , "Share duration unit": "Share duration unit"
  , "Never (until canceled)": "Never (until canceled)"
  , "Hours": "Hours"
  , "Days": "Days"
  , "Weeks": "Weeks"
  , "Owner": "Owner"
  , "Login required": "Login required"
  , "Passcode protected": "Passcode protected"
  , "Expires": "Expires"
  , "Allowed users": "Allowed users"
  , "Anyone with link": "Anyone with link"
  , "Copy Share Link": "Copy Share Link"
  , "Shared Items": "Shared Items"
  , "Loading shared access folders...": "Loading shared access folders..."
  , "There are no shared access folders.": "There are no shared access folders."
  , "Cancel Edit": "Cancel Edit"
  , "Display name": "Display name"
  , "Folder path (inside the owner's storage)": "Folder path (inside the owner's storage)"
  , "Allowed emails": "Allowed emails"
  , "Add account emails to grant access to this folder.": "Add account emails to grant access to this folder."
  , "Folder": "Folder"
  , "Members": "Members"
  , "None": "None"
  , "Yes": "Yes"
  , "No": "No"
  , "Never": "Never"
  , "Failed to load users": "Failed to load users"
  , "Failed to load share links": "Failed to load share links"
  , "Failed to load shared access folders": "Failed to load shared access folders"
  , "Failed to create user": "Failed to create user"
  , "User created": "User created"
  , "Failed to update user": "Failed to update user"
  , "User updated": "User updated"
  , "Failed to remove user": "Failed to remove user"
  , "User removed": "User removed"
  , "Failed to update signup policy": "Failed to update signup policy"
  , "Failed to update authentication provider": "Failed to update authentication provider"
  , "Failed to save OAuth settings": "Failed to save OAuth settings"
  , "OAuth settings saved": "OAuth settings saved"
  , "Failed to save email settings": "Failed to save email settings"
  , "Email settings saved": "Email settings saved"
  , "Failed to update share link": "Failed to update share link"
  , "Share link updated": "Share link updated"
  , "Failed to remove share link": "Failed to remove share link"
  , "Share link removed": "Share link removed"
  , "Failed to remove shared access folder": "Failed to remove shared access folder"
  , "Shared access folder removed": "Shared access folder removed"
  , "Failed to update shared access folder": "Failed to update shared access folder"
  , "Shared access folder updated": "Shared access folder updated"
  , "Share link copied": "Share link copied"
  , "Failed to copy share link": "Failed to copy share link"
  , "Settings saved": "Settings saved"
  , "Failed to save settings": "Failed to save settings"
  , "Password updated": "Password updated"
  , "Failed to update password": "Failed to update password"
  , "Failed to open user files": "Failed to open user files"
  , "Failed to restore admin session": "Failed to restore admin session"
  , "View accounts, update access, manage settings, or remove users.": "View accounts, update access, manage settings, or remove users."
  , "View active links, copy them, edit access settings, or remove them.": "View active links, copy them, edit access settings, or remove them."
  , "Review shared folders and revoke access when needed.": "Review shared folders and revoke access when needed."
  , "Account disabled": "Account disabled"
  , "Account enabled": "Account enabled"
  , "but the notification email could not be sent.": "but the notification email could not be sent."
  , "Users": "Users"
  , "Administrator": "Administrator"
  , "User": "User"
  , "Disabled": "Disabled"
  , "Active": "Active"
  , "First Admin": "First Admin"
  , "The first administrator account cannot be disabled, demoted, or removed.": "The first administrator account cannot be disabled, demoted, or removed."
};

export default en;
