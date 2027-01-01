// i18n/locales/pl.js

const pl = {
  "authErrors": {
    "unknown_error": {
      "short": "Wystąpił nieznany błąd",
      "long": "Wystąpił nieznany błąd. Spróbuj ponownie później."
    },
    "email_password_missing": {
      "short": "Brak danych",
      "long": "Proszę podać adres e-mail oraz hasło aby kontynuować."
    },
    "googleEmail_email_password_type_missing": {
      "short": "Brak danych",
      "long": "Proszę podać Google adres e-mail, adres e-mail, hasło oraz typ aby kontynuować."
    },
    "email_password_signature_missing": {
      "short": "Brak danych",
      "long": "Proszę podać adres e-mail, hasło oraz podpis aby kontynuować."
    },
    "invalid_credentials": {
      "short": "Nieprawidłowe dane",
      "long": "Podany adres e-mail lub hasło są nieprawidłowe. Spróbuj ponownie."
    },
    "password_requirements_false": {
      "short": "Nieprawidłowe hasło",
      "long": "Hasło musi zawierać co najmniej jedną wielką literę, jedną małą literę, jedną cyfrę, jeden znak specjalny oraz mieć co najmniej 8 znaków długości."
    },
    "user_already_exists": {
      "short": "Adres e-mail już zarejestrowany",
      "long": "Konto z tym adresem e-mail już istnieje. Proszę spróbuj się zalogować."
    },
    "user_already_exists_linked": {
      "short": "Adres e-mail już powiązany",
      "long": "Ten adres e-mail jest już powiązany z istniejącym kontem. Proszę się zalogować."
    },
    "user_already_exists_link_google": {
      "short": "Połącz z Google",
      "long": "Ten adres e-mail jest już zarejestrowany. Możesz połączyć konto Google, logując się najpierw za pomocą hasła."
    },
    "user_not_found": {
      "short": "Nie znaleziono użytkownika",
      "long": "Nie znaleźliśmy konta z tym adresem e-mail. Proszę najpierw się zarejestrować."
    },
    "email_signature_missing": {
      "short": "Nieprawidłowa weryfikacja",
      "long": "Weryfikacja adresu e-mail nie powiodła się z powodu braku podpisu. Spróbuj ponownie."
    },
    "invalid_type": {
      "short": "Nieprawidłowy provider",
      "long": "Ten typ uwierzytelniania nie jest obsługiwany. Użyj prawidłowego providera."
    },
    "email_missing": {
      "short": "Wymagany adres e-mail",
      "long": "Proszę podać adres e-mail aby kontynuować z uwierzytelnianiem."
    }
  },
  "emailTemplates": {
    "passwordReset": {
      "subject": "Zresetuj hasło do Cloud Storage",
      "title": "Resetowanie hasła",
      "paragraphs": ["Użyj przycisku poniżej, aby ustawić nowe hasło do konta Cloud Storage."],
      "note": "Link wygaśnie za godzinę. Jeśli nie proszono o jego wysłanie, możesz zignorować tę wiadomość.",
      "text": "Użyj tego linku, aby zresetować hasło. Link wygaśnie za godzinę:\n\n{resetUrl}\n\nJeśli nie proszono o reset hasła, możesz zignorować tę wiadomość.",
      "buttonLabel": "Zresetuj hasło",
      "linkPrompt": "Przycisk nie działa? Skopiuj ten link do przeglądarki:"
    },
    "accountDisabled": {
      "subject": "Twoje konto Cloud Storage zostało wyłączone",
      "title": "Konto wyłączone",
      "paragraphs": ["Administrator wyłączył dostęp do Twojego konta Cloud Storage."],
      "note": "Jeśli uważasz, że to pomyłka, skontaktuj się z administratorem.",
      "text": "Administrator wyłączył dostęp do Twojego konta Cloud Storage. Jeśli uważasz, że to pomyłka, skontaktuj się z administratorem."
    },
    "accountEnabled": {
      "subject": "Twoje konto Cloud Storage zostało włączone",
      "title": "Konto włączone",
      "paragraphs": ["Administrator przywrócił dostęp do Twojego konta Cloud Storage. Możesz ponownie się zalogować."],
      "note": "Jeśli ta zmiana jest dla Ciebie zaskoczeniem, skontaktuj się z administratorem.",
      "text": "Administrator przywrócił dostęp do Twojego konta Cloud Storage. Możesz ponownie się zalogować. Jeśli ta zmiana jest dla Ciebie zaskoczeniem, skontaktuj się z administratorem."
    },
    "accountDeletionScheduled": {
      "subject": "Zaplanowano usunięcie Twojego konta Cloud Storage",
      "title": "Zaplanowano usunięcie konta",
      "paragraphsWithCancel": ["Otrzymaliśmy prośbę o usunięcie konta. Twoje konto i zapisane dane zostaną trwale usunięte {date}.", "Możesz anulować tę prośbę przed tą datą, używając przycisku poniżej."],
      "paragraphsWithoutCancel": ["Otrzymaliśmy prośbę o usunięcie konta. Twoje konto i zapisane dane zostaną trwale usunięte {date}.", "Aby anulować tę prośbę przed tą datą, skontaktuj się z administratorem."],
      "note": "Jeśli nie proszono o usunięcie konta, anuluj tę operację i skontaktuj się z administratorem.",
      "textWithCancel": "Otrzymaliśmy prośbę o usunięcie konta. Twoje konto i zapisane dane zostaną trwale usunięte {date}.\n\nMożesz anulować tę prośbę przed tą datą, korzystając z poniższego linku.\n\n{cancelUrl}\n\nJeśli nie proszono o usunięcie konta, anuluj tę operację i skontaktuj się z administratorem.",
      "textWithoutCancel": "Otrzymaliśmy prośbę o usunięcie konta. Twoje konto i zapisane dane zostaną trwale usunięte {date}.\n\nAby anulować tę prośbę przed tą datą, skontaktuj się z administratorem.\n\nJeśli nie proszono o usunięcie konta, skontaktuj się z administratorem.",
      "buttonLabel": "Anuluj usunięcie",
      "linkPrompt": "Przycisk nie działa? Otwórz ten link, aby sprawdzić lub anulować usunięcie:"
    },
    "deletionCancelled": {
      "subject": "Usunięcie Twojego konta Cloud Storage zostało anulowane",
      "title": "Usunięcie anulowane",
      "paragraphs": ["Prośba o usunięcie konta została anulowana. Twoje konto i zapisane dane są nadal dostępne."],
      "note": "Jeśli nie anulowano tej prośby, skontaktuj się z administratorem.",
      "text": "Prośba o usunięcie konta została anulowana. Twoje konto i zapisane dane są nadal dostępne.\n\nZaloguj się na swoje konto:\n{loginUrl}\n\nJeśli nie anulowano tej prośby, skontaktuj się z administratorem.",
      "buttonLabel": "Zaloguj się",
      "linkPrompt": "Przycisk nie działa? Otwórz ten link, aby się zalogować:"
    },
    "accountRemoved": {
      "subject": "Twoje konto Cloud Storage zostało trwale usunięte",
      "title": "Konto trwale usunięte",
      "paragraphs": ["Administrator trwale usunął Twoje konto Cloud Storage i zapisane dane. Tej operacji nie można cofnąć."],
      "note": "Jeśli uważasz, że to pomyłka, skontaktuj się z administratorem.",
      "text": "Administrator trwale usunął Twoje konto Cloud Storage i zapisane dane. Tej operacji nie można cofnąć. Jeśli uważasz, że to pomyłka, skontaktuj się z administratorem."
    },
    "autoUpdateCompleted": {
      "subject": "Cloud Storage został automatycznie zaktualizowany do wersji {version}",
      "title": "Cloud zaktualizowany",
      "paragraphs": ["Cloud Storage został automatycznie zaktualizowany do wydania {version}.", "Data publikacji: {publishedAt}. Aktualizacja zakończona: {updatedAt}. Zależności zainstalowano za pomocą {packageManager}."],
      "note": "Aplikacja została automatycznie uruchomiona ponownie po zakończeniu transferów plików i 20-minutowym okresie oczekiwania.",
      "text": "Cloud Storage został automatycznie zaktualizowany do wydania {version}.\n\nWydanie: {releaseUrl}\nData publikacji: {publishedAt}\nAktualizacja zakończona: {updatedAt}\nZależności zainstalowano za pomocą: {packageManager}\n\nAplikacja została automatycznie uruchomiona ponownie po zakończeniu transferów plików i 20-minutowym okresie oczekiwania."
    },
    "autoUpdateFailed": {
      "subject": "Aktualizacja Cloud Storage do wersji {version} nie powiodła się",
      "title": "Aktualizacja Cloud nie powiodła się",
      "paragraphs": ["Automatyczna aktualizacja do wydania {version} nie zakończyła się pomyślnie.", "Szczegóły błędu: {message}"],
      "note": "Cloud próbował przywrócić poprzednią wersję. Sprawdź dzienniki serwera, aby potwierdzić przywrócenie.",
      "text": "Automatyczna aktualizacja do wydania {version} nie zakończyła się pomyślnie.\n\nSzczegóły błędu: {message}\nNiepowodzenie: {failedAt}\n\nCloud próbował przywrócić poprzednią wersję. Sprawdź dzienniki serwera, aby potwierdzić przywrócenie."
    }
  },
  "Search": "Szukaj",
  "Settings": "Ustawienia",
  "Edit Gravatar": "Edytuj Gravatar",
  "Admin Panel": "Panel administratora",
  "Logout": "Wyloguj",
  "Language": "Język",
  "Default Language": "Domyślny język",
  "Choose the default language for visitors and new user profiles. Existing user language choices remain unchanged.": "Wybierz domyślny język dla gości i nowych kont. Zapisane wybory języka użytkowników pozostaną bez zmian.",
  "English (UK)": "Angielski (Wielka Brytania)",
  "Default language updated": "Zaktualizowano język domyślny",
  "Failed to update default language": "Nie udało się zaktualizować języka domyślnego",
  "Choose the language used throughout the app.": "Wybierz język używany w całej aplikacji.",
  "English": "Angielski",
  "Polish": "Polski",
  "Settings saved successfully": "Ustawienia zostały zapisane",
  "Failed to save settings": "Nie udało się zapisać ustawień",
  "Error saving settings": "Błąd podczas zapisywania ustawień",
  "You have unsaved changes": "Masz niezapisane zmiany",
  "Reset": "Przywróć",
  "Saving...": "Zapisywanie...",
  "Save Changes": "Zapisz zmiany",
  "Profile": "Profil",
  "Security": "Bezpieczeństwo",
  "Sessions": "Sesje",
  "Appearance": "Wygląd",
  "View & Display": "Widok i wyświetlanie",
  "Performance": "Wydajność",
  "Danger Zone": "Strefa niebezpieczna",
  "User Profile": "Profil użytkownika",
  "Manage your profile picture via Gravatar": "Zarządzaj zdjęciem profilowym przez Gravatar",
  "Theme": "Motyw",
  "Choose the theme used throughout the app.": "Wybierz motyw używany w całej aplikacji.",
  "Light": "Jasny",
  "Dark": "Ciemny",
  "High Contrast": "Wysoki kontrast",
  "System": "Systemowy",
  "Passkeys": "Klucze dostępu",
  "Use a device passkey to sign in without a password.": "Użyj klucza dostępu urządzenia, aby logować się bez hasła.",
  "Name this passkey": "Nadaj nazwę temu kluczowi dostępu",
  "Choose a name you will recognize later.": "Wybierz nazwę, którą później rozpoznasz.",
  "Laptop, phone, or security key": "Laptop, telefon lub klucz bezpieczeństwa",
  "Adding...": "Dodawanie...",
  "Add passkey": "Dodaj klucz dostępu",
  "Remove": "Usuń",
  "Connected Providers": "Połączone usługi",
  "Link another provider so you have another way to sign in.": "Połącz inną usługę, aby mieć dodatkowy sposób logowania.",
  "Connected": "Połączono",
  "Not connected": "Nie połączono",
  "Unlink": "Odłącz",
  "Link": "Połącz",
  "Session Tokens": "Tokeny sesji",
  "View and revoke active browser sessions for your account": "Wyświetl i unieważnij aktywne sesje przeglądarki na koncie",
  "Loading...": "Wczytywanie...",
  "Refresh": "Odśwież",
  "Clear Revoked Tokens": "Usuń unieważnione tokeny",
  "Clearing...": "Usuwanie...",
  "Revoke Every Device": "Unieważnij na wszystkich urządzeniach",
  "Revoking...": "Unieważnianie...",
  "No active session tokens found.": "Nie znaleziono aktywnych tokenów sesji.",
  "Last used:": "Ostatnio użyto:",
  "This Device": "To urządzenie",
  "Revoke": "Unieważnij",
  "Default View": "Widok domyślny",
  "Choose your preferred view for file lists": "Wybierz preferowany widok list plików",
  "Menu Navigation Style": "Styl nawigacji menu",
  "Choose whether menus use the slide animation or keep a static icon sidebar": "Wybierz animację wysuwania lub pozostaw statyczny pasek ikon w menu",
  "Slide-away navigation": "Nawigacja wysuwana",
  "Static icon sidebar": "Statyczny pasek ikon",
  "Default Sort": "Domyślne sortowanie",
  "Choose how files are sorted by default": "Wybierz domyślny sposób sortowania plików",
  "Image Quality": "Jakość obrazu",
  "Quality for viewing images in the file viewer": "Jakość wyświetlania obrazów w podglądzie plików",
  "Upload Quality": "Jakość przesyłania",
  "Quality for uploaded files (affects file size)": "Jakość przesyłanych plików (wpływa na ich rozmiar)",
  "Thumbnail Resolution": "Rozdzielczość miniatur",
  "Resolution for thumbnail previews (affects loading speed)": "Rozdzielczość podglądu miniatur (wpływa na szybkość wczytywania)",
  "Bin": "Kosz",
  "Move deleted files to the hidden bin before permanent deletion": "Przenoś usunięte pliki do ukrytego kosza przed trwałym usunięciem",
  "Move deleted files to bin": "Przenoś usunięte pliki do kosza",
  "Keep deleted files for": "Przechowuj usunięte pliki przez",
  "days": "dni",
  "Export Data": "Eksportuj dane",
  "Download a copy of all your files and database entries": "Pobierz kopię wszystkich plików i danych z bazy",
  "Download My Data": "Pobierz moje dane",
  "Delete Account": "Usuń konto",
  "Disable your account for 30 days, then permanently delete all data": "Wyłącz konto na 30 dni, a następnie trwale usuń wszystkie dane",
  "Delete My Account": "Usuń moje konto",
  "Forgot Password": "Nie pamiętasz hasła?",
  "Enter your account email and we'll send you a reset link.": "Podaj adres e-mail konta, a wyślemy Ci link do zmiany hasła.",
  "Email": "E-mail",
  "Sending...": "Wysyłanie...",
  "Send Reset Link": "Wyślij link do zmiany hasła",
  "Back to login": "Wróć do logowania",
  "Login": "Logowanie",
  "Login into your cloud storage account": "Zaloguj się do swojego konta Cloud",
  "Password": "Hasło",
  "or": "lub",
  "Log In": "Zaloguj się",
  "Forgot your password?": "Nie pamiętasz hasła?",
  "Don't have an account yet? Sign Up": "Nie masz jeszcze konta? Zarejestruj się",
  "Signup": "Rejestracja",
  "Create Admin Account": "Utwórz konto administratora",
  "Set up the first administrator account for Cloud Storage": "Skonfiguruj pierwsze konto administratora Cloud Storage",
  "Make an account for your cloud storage": "Utwórz konto do przechowywania plików w chmurze",
  "Sign up has been disabled by an administrator.": "Administrator wyłączył możliwość rejestracji.",
  "Repeat Password": "Powtórz hasło",
  "Uppercase letter": "Wielka litera",
  "Lowercase letter": "Mała litera",
  "Number": "Cyfra",
  "Special character": "Znak specjalny",
  "8 characters": "8 znaków",
  "Match passwords": "Hasła są zgodne",
  "Sign Up": "Zarejestruj się",
  "Already have an account? Log In": "Masz już konto? Zaloguj się",
  "Reset Password": "Zmień hasło",
  "Choose a new password for your cloud storage account": "Wybierz nowe hasło do konta Cloud",
  "Password does not meet all requirements.": "Hasło nie spełnia wszystkich wymagań.",
  "Passwords do not match.": "Hasła nie są zgodne.",
  "Unable to reset your password.": "Nie można zmienić hasła.",
  "Your password has been updated. You can now log in.": "Hasło zostało zmienione. Możesz się teraz zalogować."
  , "Toggle navigation": "Przełącz nawigację"
  , "Unable to send a password reset email.": "Nie można wysłać wiadomości z linkiem do zmiany hasła."
  , "Toggle Password Visibility": "Pokaż lub ukryj hasło"
  , "Toggle Repeat Password Visibility": "Pokaż lub ukryj powtórzone hasło"
  , "Passkey name": "Nazwa klucza dostępu"
  , "Passkey": "Klucz dostępu"
  , "Web Session": "Sesja przeglądarki"
  , "Extra Large Icons": "Bardzo duże ikony"
  , "Large Icons": "Duże ikony"
  , "Medium Icons": "Średnie ikony"
  , "Small Icons": "Małe ikony"
  , "Date Modified": "Data modyfikacji"
  , "Date modified": "Data modyfikacji"
  , "Best Quality": "Najwyższa jakość"
  , "Medium Quality": "Średnia jakość"
  , "Low Quality": "Niska jakość"
  , "Private Disk": "Dysk prywatny"
  , "Favourites": "Ulubione"
  , "Shared": "Udostępnione"
  , "Collapse folder": "Zwiń folder"
  , "Expand folder": "Rozwiń folder"
  , "Confirm Action": "Potwierdź działanie"
  , "Are you sure?": "Czy na pewno?"
  , "Confirm": "Potwierdź"
  , "Cancel": "Anuluj"
  , "Working...": "Przetwarzanie..."
  , "Toggle Favourites": "Zmień ulubione"
  , "Remove from Favourites": "Usuń z ulubionych"
  , "Add to Favourites": "Dodaj do ulubionych"
  , "Move to Bin": "Przenieś do kosza"
  , "Delete": "Usuń"
  , "New": "Nowy"
  , "Upload": "Prześlij"
  , "Download": "Pobierz"
  , "Rename": "Zmień nazwę"
  , "Share": "Udostępnij"
  , "Sort": "Sortuj"
  , "View": "Widok"
  , "More": "Więcej"
  , "Folder": "Folder"
  , "File": "Plik"
  , "Text Document": "Dokument tekstowy"
  , "File folder": "Folder plików"
  , "Image": "Obraz"
  , "Video": "Wideo"
  , "Audio": "Dźwięk"
  , "Raw Image": "Obraz RAW"
  , "PDF Document": "Dokument PDF"
  , "Word Document": "Dokument Word"
  , "Excel Spreadsheet": "Arkusz kalkulacyjny Excel"
  , "PowerPoint": "Prezentacja PowerPoint"
  , "Rich Text Document": "Dokument RTF"
  , "JavaScript": "JavaScript"
  , "React JSX": "React JSX"
  , "TypeScript": "TypeScript"
  , "TypeScript JSX": "TypeScript JSX"
  , "HTML Document": "Dokument HTML"
  , "CSS Stylesheet": "Arkusz stylów CSS"
  , "SCSS Stylesheet": "Arkusz stylów SCSS"
  , "Sass Stylesheet": "Arkusz stylów Sass"
  , "Python": "Python"
  , "Java": "Java"
  , "C Source": "Kod źródłowy C"
  , "C++ Source": "Kod źródłowy C++"
  , "Header File": "Plik nagłówkowy"
  , "C# Source": "Kod źródłowy C#"
  , "PHP": "PHP"
  , "Ruby": "Ruby"
  , "Go Source": "Kod źródłowy Go"
  , "Rust Source": "Kod źródłowy Rust"
  , "Swift Source": "Kod źródłowy Swift"
  , "SQL Script": "Skrypt SQL"
  , "ZIP Archive": "Archiwum ZIP"
  , "RAR Archive": "Archiwum RAR"
  , "7-Zip Archive": "Archiwum 7-Zip"
  , "TAR Archive": "Archiwum TAR"
  , "Gzip Archive": "Archiwum Gzip"
  , "JSON File": "Plik JSON"
  , "XML File": "Plik XML"
  , "YAML File": "Plik YAML"
  , "TOML File": "Plik TOML"
  , "Configuration File": "Plik konfiguracyjny"
  , "Document": "Dokument"
  , "Code": "Kod"
  , "Archive": "Archiwum"
  , "Executable": "Plik wykonywalny"
  , "Other": "Inny"
  , "Unknown": "Nieznany"
  , "Upload Files": "Prześlij pliki"
  , "Upload Folder": "Prześlij folder"
  , "Upload via QR Code": "Prześlij za pomocą kodu QR"
  , "Download via QR Code": "Pobierz za pomocą kodu QR"
  , "Favorite": "Ulubione"
  , "Properties": "Właściwości"
  , "Unfavorite": "Usuń z ulubionych"
  , "Folder created": "Utworzono folder"
  , "File created": "Utworzono plik"
  , "High (1920x1080)": "Wysoka (1920x1080)"
  , "Medium (1280x720)": "Średnia (1280x720)"
  , "Low (854x480)": "Niska (854x480)"
  , "The bin is empty.": "Kosz jest pusty."
  , "Delete all": "Usuń wszystko"
  , "Preview": "Podgląd"
  , "Restore": "Przywróć"
  , "Delete forever": "Usuń na zawsze"
  , "Empty Bin": "Opróżnij kosz"
  , "Private Storage": "Pamięć prywatna"
  , "This Disk": "Ten dysk"
  , "Name": "Nazwa"
  , "Type": "Typ"
  , "Size": "Rozmiar"
  , "List": "Lista"
  , "Details": "Szczegóły"
  , "Tiles": "Kafelki"
  , "Settings reset to saved values": "Przywrócono zapisane ustawienia"
  , "Your profile picture is managed through": "Zdjęciem profilowym zarządza serwis"
  , "Edit Profile on Gravatar": "Edytuj profil w Gravatar"
  , "Deleting...": "Usuwanie..."
  , "Disable Account": "Wyłącz konto"
  , "Your account will be disabled for 30 days. After that, all your data will be permanently deleted. You can cancel the deletion anytime within those 30 days.": "Konto zostanie wyłączone na 30 dni, a następnie wszystkie dane zostaną trwale usunięte. Możesz anulować usunięcie w dowolnym momencie w ciągu tych 30 dni."
  , "You can cancel deletion from the account-disabled page while the 30-day window is still active.": "Możesz anulować usunięcie na stronie wyłączonego konta, dopóki trwa 30-dniowy okres."
  , "Enter your password to confirm:": "Wpisz hasło, aby potwierdzić:"
  , "Your password": "Twoje hasło"
  , "Export Your Data": "Eksportuj swoje dane"
  , "Select what data you would like to export:": "Wybierz dane, które chcesz wyeksportować:"
  , "All Cloud Stored Files": "Wszystkie pliki zapisane w chmurze"
  , "All your files and folders from cloud storage": "Wszystkie pliki i foldery z pamięci w chmurze"
  , "Database Entries": "Wpisy bazy danych"
  , "User info, settings, and metadata (password removed for security)": "Informacje o użytkowniku, ustawienia i metadane (hasło pominięto ze względów bezpieczeństwa)"
  , "Everything": "Wszystko"
  , "All files and database entries combined": "Wszystkie pliki i wpisy bazy danych"
  , "Exporting...": "Eksportowanie..."
  , "Download Export": "Pobierz eksport"
  , "View All": "Zobacz wszystkie"
  , "No favourites yet": "Brak ulubionych"
  , "Star files and folders to see them here": "Oznacz pliki i foldery gwiazdką, aby pojawiły się tutaj"
  , "All storage": "Cała pamięć"
  , "Main Storage": "Pamięć główna"
  , "Secure folder": "Zabezpieczony folder"
  , "Shared with you": "Udostępnione Tobie"
  , "Options": "Opcje"
  , "Unselect All": "Odznacz wszystko"
  , "Select All": "Zaznacz wszystko"
  , "Sort By": "Sortuj według"
  , "File Size": "Rozmiar pliku"
  , "Modified Date": "Data modyfikacji"
  , "File Type": "Typ pliku"
  , "New folder": "Nowy folder"
  , "Enter new folder name": "Wpisz nazwę nowego folderu"
  , "Create folder": "Utwórz folder"
  , "Shared views": "Widoki udostępniania"
  , "Shared (to you)": "Udostępnione Tobie"
  , "Shared (by you)": "Udostępnione przez Ciebie"
  , "Shared Access": "Dostęp współdzielony"
  , "For you": "Dla Ciebie"
  , "By you": "Przez Ciebie"
  , "Access": "Dostęp"
  , "Enter passcode": "Wpisz kod dostępu"
  , "Shared folders": "Udostępnione foldery"
  , "No shared folders yet.": "Brak udostępnionych folderów."
  , "All folders": "Wszystkie foldery"
  , "Shared by you": "Udostępnione przez Ciebie"
  , "Failed to load": "Nie udało się wczytać"
  , "is locked": "jest zablokowany"
  , "Unable to unlock": "Nie można odblokować"
  , "created": "utworzony"
  , "unlocked": "odblokowany"
  , "Unlock": "Odblokuj"
  , "Set up": "Skonfiguruj"
  , "Enter your unlock": "Wpisz"
  , "to view this private folder": "aby wyświetlić ten prywatny folder"
  , "Choose how you want to protect your private folder": "Wybierz sposób ochrony prywatnego folderu"
  , "Unlock method": "Metoda odblokowania"
  , "PIN": "PIN"
  , "Password": "Hasło"
  , "Method": "Metoda"
  , "Create": "Utwórz"
  , "is empty": "jest pusty"
  , "All shares": "Wszystkie udostępnienia"
  , "Select a share to view or download files.": "Wybierz udostępnienie, aby wyświetlić lub pobrać pliki."
  , "This share is passcode protected.": "To udostępnienie jest chronione kodem dostępu."
  , "Unlock share": "Odblokuj udostępnienie"
  , "Remove me from this share": "Usuń mnie z tego udostępnienia"
  , "Download all": "Pobierz wszystko"
  , "This folder is empty.": "Ten folder jest pusty."
  , "Select a shared folder.": "Wybierz udostępniony folder."
  , "Share a folder": "Udostępnij folder"
  , "Folder path": "Ścieżka folderu"
  , "Share name": "Nazwa udostępnienia"
  , "User emails": "Adresy e-mail użytkowników"
  , "Share folder": "Udostępnij folder"
  , "Deleted": "Usunięto"
  , "Original location": "Oryginalna lokalizacja"
  , "Permanently delete all": "Usuń trwale wszystkie"
  , "items": "elementów"
  , "in the Bin": "w Koszu"
  , "This cannot be undone.": "Tego nie można cofnąć."
  , "Permanently delete": "Usuń trwale"
  , "Expires": "Wygasa"
  , "No expiration": "Bez wygaśnięcia"
  , "items selected": "zaznaczonych elementów"
  , "General": "Ogólne"
  , "multiple": "wiele"
  , "types": "typów"
  , "Extension": "Rozszerzenie"
  , "Location": "Lokalizacja"
  , "Size": "Rozmiar"
  , "bytes": "bajtów"
  , "Dates": "Daty"
  , "Created": "Utworzono"
  , "Modified": "Zmodyfikowano"
  , "Accessed": "Ostatni dostęp"
  , "varies": "różne"
  , "Folder Details": "Szczegóły folderu"
  , "item": "element"
  , "Contains Subfolders": "Zawiera podfoldery"
  , "Yes": "Tak"
  , "No": "Nie"
  , "Total Size": "Całkowity rozmiar"
  , "Last Activity": "Ostatnia aktywność"
  , "Permissions": "Uprawnienia"
  , "Technical Details": "Szczegóły techniczne"
  , "Encoding": "Kodowanie"
  , "MIME Type": "Typ MIME"
  , "GPS Coordinates": "Współrzędne GPS"
  , "Altitude": "Wysokość"
  , "meters": "metrów"
  , "Camera Information": "Informacje o aparacie"
  , "Camera Make": "Producent aparatu"
  , "Camera Model": "Model aparatu"
  , "Date Taken": "Data wykonania"
  , "Lens": "Obiektyw"
  , "Camera Settings": "Ustawienia aparatu"
  , "Software": "Oprogramowanie"
  , "Image Details": "Szczegóły obrazu"
  , "Dimensions": "Wymiary"
  , "pixels": "pikseli"
  , "ISO": "ISO"
  , "Aperture": "Przesłona"
  , "Shutter Speed": "Szybkość migawki"
  , "Flash": "Lampa błyskowa"
  , "White Balance": "Balans bieli"
  , "Orientation": "Orientacja"
  , "Color Space": "Przestrzeń kolorów"
  , "Device Information": "Informacje o urządzeniu"
  , "Manufacturer": "Producent"
  , "Device Model": "Model urządzenia"
  , "OS Version": "Wersja systemu"
  , "App Version": "Wersja aplikacji"
  , "Selection Summary": "Podsumowanie zaznaczenia"
  , "File Types": "Typy plików"
  , "Folders": "Foldery"
  , "Files": "Pliki"
  , "Today": "Dzisiaj"
  , "Yesterday": "Wczoraj"
  , "days ago": "dni temu"
  , "months ago": "miesięcy temu"
  , "years ago": "lat temu"
  , "Create New Item": "Utwórz nowy element"
  , "Close": "Zamknij"
  , "New text document": "Nowy dokument tekstowy"
  , "Illegal characters hint": "Zabronione: \\\\ / : * ? \" < > | — duplikaty ignorowane (bez względu na wielkość liter)"
  , "Text": "Tekst"
  , "Name required": "Nazwa jest wymagana"
  , "Name contains illegal characters": "Nazwa zawiera niedozwolone znaki"
  , "Name cannot contain ..": "Nazwa nie może zawierać .."
  , "An item with that name already exists": "Element o tej nazwie już istnieje"
  , "Name too long": "Nazwa jest za długa"
  , "Creation failed": "Nie udało się utworzyć"
  , "Unexpected error": "Nieoczekiwany błąd"
  , "New file": "Nowy plik"
  , "Share Options": "Opcje udostępniania"
  , "Append to Existing Share": "Dodaj do istniejącego udostępnienia"
  , "Share Folder Access": "Udostępnij dostęp do folderu"
  , "Create a new share and configure access options.": "Utwórz nowe udostępnienie i skonfiguruj opcje dostępu."
  , "Append to existing share": "Dodaj do istniejącego udostępnienia"
  , "No active shares available": "Brak aktywnych udostępnień"
  , "Add selected items to an existing share": "Dodaj zaznaczone elementy do istniejącego udostępnienia"
  , "Grant selected folders to specific users.": "Nadaj wybranym folderom dostęp konkretnym użytkownikom."
  , "Share Name": "Nazwa udostępnienia"
  , "User Emails": "Adresy e-mail użytkowników"
  , "Add account emails to grant access to this folder.": "Dodaj adresy e-mail kont, aby nadać dostęp do tego folderu."
  , "Remove email": "Usuń adres e-mail"
  , "Add email": "Dodaj e-mail"
  , "Target Share": "Udostępnienie docelowe"
  , "Target share": "Udostępnienie docelowe"
  , "No shares available": "Brak dostępnych udostępnień"
  , "Allowed Emails": "Dozwolone adresy e-mail"
  , "No email restrictions added. Use + to add one.": "Nie dodano ograniczeń adresów e-mail. Użyj +, aby dodać."
  , "Password / Passcode (optional)": "Hasło / kod dostępu (opcjonalnie)"
  , "Leave blank for no passcode": "Pozostaw puste, aby nie używać kodu"
  , "Duration": "Czas trwania"
  , "Never (until canceled)": "Nigdy (do anulowania)"
  , "Hours": "Godziny"
  , "Days": "Dni"
  , "Weeks": "Tygodnie"
  , "Items in this share": "Elementy w tym udostępnieniu"
  , "Appending...": "Dodawanie..."
  , "Creating...": "Tworzenie..."
  , "Append": "Dodaj"
  , "Back": "Wstecz"
  , "There aren't any active shares.": "Nie ma żadnych aktywnych udostępnień."
  , "item(s)": "element(ów)"
  , "Edit": "Edytuj"
  , "Copy Link": "Kopiuj link"
  , "Cancel Share": "Anuluj udostępnienie"
  , "Select a share to see files and settings.": "Wybierz udostępnienie, aby zobaczyć pliki i ustawienia."
  , "Set New Passcode": "Ustaw nowy kod dostępu"
  , "Leave blank to keep current": "Pozostaw puste, aby zachować obecny"
  , "Remove passcode protection": "Usuń ochronę kodem dostępu"
  , "Save": "Zapisz"
  , "Login required": "Wymagane logowanie:"
  , "Passcode protected": "Chronione kodem:"
  , "Allowed users": "Dozwoleni użytkownicy"
  , "Anyone with link": "Każda osoba z linkiem"
  , "Copy Share Link": "Kopiuj link udostępnienia"
  , "Shared Items": "Udostępnione elementy"
  , "Show location of file": "Pokaż lokalizację pliku"
  , "Remove file from sharing": "Usuń plik z udostępnienia"
  , "Access Logs": "Logi dostępu"
  , "Clear Logs": "Wyczyść logi"
  , "Show max 10": "Pokaż maks. 10"
  , "Show max 50": "Pokaż maks. 50"
  , "Show max 100": "Pokaż maks. 100"
  , "Show max custom": "Pokaż maks. niestandardowo"
  , "No log entries yet.": "Brak wpisów w logach."
  , "Leave share": "Opuść udostępnienie"
  , "Are you sure you want to leave": "Czy na pewno chcesz opuścić"
  , "this share": "to udostępnienie"
  , "You will lose access to its contents.": "Stracisz dostęp do jego zawartości."
  , "Remove shared folder": "Usuń udostępniony folder"
  , "Leave shared folder": "Opuść udostępniony folder"
  , "Remove": "Usuń"
  , "this shared folder": "ten udostępniony folder"
  , "from shared access": "z udostępnionego dostępu"
  , "Other members will lose access, but the folder and its contents will remain.": "Inni użytkownicy stracą dostęp, ale folder i jego zawartość pozostaną."
  , "Remove share": "Usuń udostępnienie"
  , "Delete item": "Usuń element"
  , "Delete selected items": "Usuń zaznaczone elementy"
  , "selected items": "zaznaczonych elementów"
  , "Remove Account": "Usuń konto"
  , "this user": "tego użytkownika"
  , "and all of their files": "i wszystkie jego pliki"
  , "Remove Share Link": "Usuń link udostępnienia"
  , "this share link": "ten link udostępnienia"
  , "Anyone using the link will lose access.": "Każda osoba używająca linku utraci dostęp."
  , "Revoke Shared Access": "Cofnij udostępniony dostęp"
  , "All members will lose access.": "Wszyscy członkowie stracą dostęp."
  , "Revoke Access": "Cofnij dostęp"
  , "Delete File": "Usuń plik"
  , "Are you sure you want to delete": "Czy na pewno chcesz usunąć"
  , "This action cannot be undone.": "Tej czynności nie można cofnąć."
  , "Item": "Element"
  , "Items": "Elementy"
  , "Add Favourites": "Dodaj do ulubionych"
  , "Add": "Dodaj"
  , "to favourites": "do ulubionych"
  , "Remove Favourites": "Usuń z ulubionych"
  , "from favourites": "z ulubionych"
  , "Manage Users": "Zarządzaj użytkownikami"
  , "Manage Share Links": "Zarządzaj linkami udostępnienia"
  , "Shared Access Folders": "Udostępnione foldery"
  , "Email Configuration": "Konfiguracja poczty"
  , "Return To Admin": "Wróć do panelu administratora"
  , "Create User": "Utwórz użytkownika"
  , "Registration": "Rejestracja"
  , "Control whether anyone can create accounts on their own.": "Kontroluj, czy każdy może samodzielnie utworzyć konto."
  , "Allow public sign up": "Zezwalaj na publiczną rejestrację"
  , "Automatic Updates": "Automatyczne aktualizacje"
  , "Check official Cloud GitHub releases automatically. Updates wait for active file transfers, then allow a 20-minute cooldown before restarting.": "Automatycznie sprawdzaj oficjalne wydania Cloud w serwisie GitHub. Aktualizacje czekają na zakończenie transferów plików, a następnie odczekują 20 minut przed ponownym uruchomieniem."
  , "Enable automatic updates": "Włącz automatyczne aktualizacje"
  , "Check for updates every (days)": "Sprawdzaj aktualizacje co (dni)"
  , "Save Update Interval": "Zapisz częstotliwość aktualizacji"
  , "Check for updates": "Sprawdź aktualizacje"
  , "Checking for updates...": "Sprawdzanie aktualizacji..."
  , "Cloud is up to date": "Cloud jest aktualny"
  , "Update found. It will install after active transfers and the cooldown.": "Znaleziono aktualizację. Zostanie zainstalowana po zakończeniu transferów i okresie oczekiwania."
  , "An update is available, but automatic updates are disabled.": "Aktualizacja jest dostępna, ale automatyczne aktualizacje są wyłączone."
  , "An automatic update is already in progress": "Automatyczna aktualizacja jest już w toku"
  , "Failed to check for updates": "Nie udało się sprawdzić aktualizacji"
  , "Automatic update setting saved": "Zapisano ustawienia automatycznych aktualizacji"
  , "Failed to save automatic update settings": "Nie udało się zapisać ustawień automatycznych aktualizacji"
  , "Update interval must be between 1 and 365 days": "Częstotliwość aktualizacji musi wynosić od 1 do 365 dni"
  , "Authentication Providers": "Usługi uwierzytelniania"
  , "Configure Google, GitHub, and Discord sign-in.": "Skonfiguruj logowanie przez Google, GitHub i Discord."
  , "Email": "Poczta"
  , "Configure SMTP delivery for password reset messages.": "Skonfiguruj dostarczanie SMTP dla wiadomości resetujących hasło."
  , "Disabled providers are removed from login and sign-up and blocked from starting OAuth.": "Wyłączone usługi są usuwane z logowania i rejestracji oraz blokowane w procesie OAuth."
  , "Enable auth": "Włącz uwierzytelnianie"
  , "Client ID": "Identyfikator klienta"
  , "Client Secret": "Klucz klienta"
  , "Configured": "Skonfigurowano"
  , "Not configured": "Nie skonfigurowano"
  , "Client secrets are write-only. Leave a secret blank to keep the current value.": "Klucze klientów są dostępne tylko do zapisania. Pozostaw pole puste, aby zachować bieżącą wartość."
  , "Save OAuth Credentials": "Zapisz dane OAuth"
  , "SMTP Email Delivery": "Dostarczanie poczty SMTP"
  , "Configure the mail server used to send emails related to Cloud Storage.": "Skonfiguruj serwer pocztowy używany do wysyłania wiadomości związanych z Cloud Storage."
  , "SMTP Host": "Host SMTP"
  , "SMTP Port": "Port SMTP"
  , "SMTP Username": "Nazwa użytkownika SMTP"
  , "SMTP Password": "Hasło SMTP"
  , "From Address": "Adres nadawcy"
  , "Use secure SMTP (TLS)": "Użyj zabezpieczonego SMTP (TLS)"
  , "The SMTP password is write-only. Leave it blank to keep the current value.": "Hasło SMTP jest dostępne tylko do zapisania. Pozostaw pole puste, aby zachować bieżącą wartość."
  , "Save Email Settings": "Zapisz ustawienia poczty"
  , "Temporary password": "Hasło tymczasowe"
  , "Loading users...": "Wczytywanie użytkowników..."
  , "No users found.": "Nie znaleziono użytkowników."
  , "Select a user to manage.": "Wybierz użytkownika do zarządzania."
  , "Provider": "Usługa"
  , "Connected Providers": "Połączone usługi"
  , "Remove OAuth Login": "Usuń logowanie OAuth"
  , "Removing this login will prevent the user from signing in with this provider.": "Usunięcie tego logowania uniemożliwi użytkownikowi logowanie za pomocą tej usługi."
  , "OAuth login removed": "Usunięto logowanie OAuth"
  , "Failed to remove OAuth login": "Nie udało się usunąć logowania OAuth"
  , "Passkeys": "Klucze dostępu"
  , "No passkeys registered.": "Brak zarejestrowanych kluczy dostępu."
  , "Remove Passkey": "Usuń klucz dostępu"
  , "Remove this user's passkey? They will no longer be able to use it to sign in.": "Usunąć klucz dostępu tego użytkownika? Nie będzie już można użyć go do logowania."
  , "Passkey removed": "Usunięto klucz dostępu"
  , "Failed to remove passkey": "Nie udało się usunąć klucza dostępu"
  , "Account Access": "Dostęp do konta"
  , "Remove Admin": "Usuń uprawnienia administratora"
  , "Make Admin": "Nadaj uprawnienia administratora"
  , "Enable Account": "Włącz konto"
  , "Disable Account": "Wyłącz konto"
  , "User Settings": "Ustawienia użytkownika"
  , "Device": "Urządzenie"
  , "Default view": "Widok domyślny"
  , "Default sort": "Sortowanie domyślne"
  , "Thumbnail resolution": "Rozdzielczość miniatur"
  , "Save Settings": "Zapisz ustawienia"
  , "Reset Password": "Zresetuj hasło"
  , "New Password": "Nowe hasło"
  , "Updating...": "Aktualizowanie..."
  , "Update Password": "Zaktualizuj hasło"
  , "User Files": "Pliki użytkownika"
  , "Opening...": "Otwieranie..."
  , "View Files As This User": "Wyświetl pliki jako ten użytkownik"
  , "Loading share links...": "Wczytywanie linków udostępnienia..."
  , "There aren't any active shares.": "Brak aktywnych udostępnień."
  , "item(s)": "elementów"
  , "Copy Link": "Kopiuj link"
  , "Cancel Share": "Anuluj udostępnienie"
  , "Select a share to see files and settings.": "Wybierz udostępnienie, aby zobaczyć pliki i ustawienia."
  , "Share Name": "Nazwa udostępnienia"
  , "Require login": "Wymagaj logowania"
  , "Add email": "Dodaj adres e-mail"
  , "Set New Passcode": "Ustaw nowy kod"
  , "Leave blank to keep current": "Pozostaw puste, aby zachować bieżący"
  , "Remove passcode protection": "Usuń ochronę kodem"
  , "Share Duration": "Czas trwania udostępnienia"
  , "Share duration unit": "Jednostka czasu udostępnienia"
  , "Never (until canceled)": "Bezterminowo (do anulowania)"
  , "Hours": "Godziny"
  , "Days": "Dni"
  , "Weeks": "Tygodnie"
  , "Owner": "Właściciel"
  , "Login required": "Wymagane logowanie"
  , "Passcode protected": "Chronione kodem"
  , "Expires": "Wygasa"
  , "Allowed users": "Dozwoleni użytkownicy"
  , "Anyone with link": "Każda osoba z linkiem"
  , "Copy Share Link": "Kopiuj link udostępnienia"
  , "Shared Items": "Udostępnione elementy"
  , "Loading shared access folders...": "Wczytywanie udostępnionych folderów..."
  , "There are no shared access folders.": "Brak udostępnionych folderów."
  , "Cancel Edit": "Anuluj edycję"
  , "Display name": "Nazwa wyświetlana"
  , "Folder path (inside the owner's storage)": "Ścieżka folderu (w magazynie właściciela)"
  , "Allowed emails": "Dozwolone adresy e-mail"
  , "Add account emails to grant access to this folder.": "Dodaj adresy e-mail kont, aby przyznać dostęp do tego folderu."
  , "Folder": "Folder"
  , "Members": "Członkowie"
  , "None": "Brak"
  , "Yes": "Tak"
  , "No": "Nie"
  , "Never": "Nigdy"
  , "Failed to load users": "Nie udało się wczytać użytkowników"
  , "Failed to load share links": "Nie udało się wczytać linków udostępnienia"
  , "Failed to load shared access folders": "Nie udało się wczytać udostępnionych folderów"
  , "Failed to create user": "Nie udało się utworzyć użytkownika"
  , "User created": "Utworzono użytkownika"
  , "Failed to update user": "Nie udało się zaktualizować użytkownika"
  , "User updated": "Zaktualizowano użytkownika"
  , "Failed to remove user": "Nie udało się usunąć użytkownika"
  , "User removed": "Usunięto użytkownika"
  , "Failed to update signup policy": "Nie udało się zaktualizować zasad rejestracji"
  , "Failed to update authentication provider": "Nie udało się zaktualizować usługi uwierzytelniania"
  , "Failed to save OAuth settings": "Nie udało się zapisać ustawień OAuth"
  , "OAuth settings saved": "Zapisano ustawienia OAuth"
  , "Failed to save email settings": "Nie udało się zapisać ustawień poczty"
  , "Email settings saved": "Zapisano ustawienia poczty"
  , "Failed to update share link": "Nie udało się zaktualizować linku udostępnienia"
  , "Share link updated": "Zaktualizowano link udostępnienia"
  , "Failed to remove share link": "Nie udało się usunąć linku udostępnienia"
  , "Share link removed": "Usunięto link udostępnienia"
  , "Failed to remove shared access folder": "Nie udało się usunąć udostępnionego folderu"
  , "Shared access folder removed": "Usunięto udostępniony folder"
  , "Failed to update shared access folder": "Nie udało się zaktualizować udostępnionego folderu"
  , "Shared access folder updated": "Zaktualizowano udostępniony folder"
  , "Share link copied": "Skopiowano link udostępnienia"
  , "Failed to copy share link": "Nie udało się skopiować linku udostępnienia"
  , "Settings saved": "Zapisano ustawienia"
  , "Failed to save settings": "Nie udało się zapisać ustawień"
  , "Password updated": "Zaktualizowano hasło"
  , "Failed to update password": "Nie udało się zaktualizować hasła"
  , "Failed to open user files": "Nie udało się otworzyć plików użytkownika"
  , "Failed to restore admin session": "Nie udało się przywrócić sesji administratora"
  , "View accounts, update access, manage settings, or remove users.": "Wyświetlaj konta, zmieniaj dostęp, zarządzaj ustawieniami i usuwaj użytkowników."
  , "View active links, copy them, edit access settings, or remove them.": "Wyświetlaj aktywne linki, kopiuj je, edytuj ustawienia dostępu lub usuwaj."
  , "Review shared folders and revoke access when needed.": "Przeglądaj udostępnione foldery i cofnij dostęp, gdy zajdzie taka potrzeba."
  , "Account disabled": "Konto wyłączone"
  , "Account enabled": "Konto włączone"
  , "but the notification email could not be sent.": "ale nie udało się wysłać wiadomości powiadamiającej."
  , "Users": "Użytkownicy"
  , "Administrator": "Administrator"
  , "User": "Użytkownik"
  , "Disabled": "Wyłączone"
  , "Active": "Aktywne"
  , "First Admin": "Pierwszy administrator"
  , "The first administrator account cannot be disabled, demoted, or removed.": "Konto pierwszego administratora nie może zostać wyłączone, pozbawione uprawnień ani usunięte."
};

export default pl;
