import { logger } from "../logger";
import { DefaultLanguageCodeLogicModel } from "../models/logic/default-language-code.logic.model";

export class LanguageUtility {
    private static DEFAULT_LANGUAGE_CODES: DefaultLanguageCodeLogicModel[] = [
        { twoLettersCode: "af", languageCode: "af-ZA", languageCountry: "Afrikaans - South Africa" },
        { twoLettersCode: "ar", languageCode: "ar-AE", languageCountry: "Arabic - United Arab Emirates" },
        { twoLettersCode: "az", languageCode: "az-AZ", languageCountry: "Cyrl Azeri (Cyrillic) - Azerbaijan" },
        { twoLettersCode: "be", languageCode: "be-BY", languageCountry: "Belarusian - Belarus" },
        { twoLettersCode: "bg", languageCode: "bg-BG", languageCountry: "Bulgarian - Bulgaria" },
        { twoLettersCode: "ca", languageCode: "ca-ES", languageCountry: "Catalan - Catalan" },
        { twoLettersCode: "cs", languageCode: "cs-CZ", languageCountry: "Czech - Czech Republic" },
        { twoLettersCode: "da", languageCode: "da-DK", languageCountry: "Danish - Denmark" },
        { twoLettersCode: "de", languageCode: "de-DE", languageCountry: "German - Germany" },
        { twoLettersCode: "di", languageCode: "div-MV", languageCountry: "Dhivehi - Maldives" },
        { twoLettersCode: "el", languageCode: "el-GR", languageCountry: "Greek - Greece" },
        { twoLettersCode: "en", languageCode: "en-US", languageCountry: "English - United States" },
        { twoLettersCode: "en", languageCode: "en-GB", languageCountry: "English - United Kingdom" },
        { twoLettersCode: "es", languageCode: "es-MX", languageCountry: "Spanish - Mexico" },
        { twoLettersCode: "es", languageCode: "es-ES", languageCountry: "Spanish - Spain" },
        { twoLettersCode: "es", languageCode: "es-US", languageCountry: "Spanish - United States" },
        { twoLettersCode: "et", languageCode: "et-EE", languageCountry: "Estonian - Estonia" },
        { twoLettersCode: "eu", languageCode: "eu-ES", languageCountry: "Basque - Basque" },
        { twoLettersCode: "fa", languageCode: "fa-IR", languageCountry: "Farsi - Iran" },
        { twoLettersCode: "fi", languageCode: "fi-FI", languageCountry: "Finnish - Finland" },
        { twoLettersCode: "fo", languageCode: "fo-FO", languageCountry: "Faroese - Faroe Islands" },
        { twoLettersCode: "fr", languageCode: "fr-FR", languageCountry: "French - France" },
        { twoLettersCode: "gl", languageCode: "gl-ES", languageCountry: "Galician - Galician" },
        { twoLettersCode: "gu", languageCode: "gu-IN", languageCountry: "Gujarati - India" },
        { twoLettersCode: "he", languageCode: "he-IL", languageCountry: "Hebrew - Israel" },
        { twoLettersCode: "hi", languageCode: "hi-IN", languageCountry: "Hindi - India" },
        { twoLettersCode: "hr", languageCode: "hr-HR", languageCountry: "Croatian - Croatia" },
        { twoLettersCode: "hu", languageCode: "hu-HU", languageCountry: "Hungarian - Hungary" },
        { twoLettersCode: "hy", languageCode: "hy-AM", languageCountry: "Armenian - Armenia" },
        { twoLettersCode: "id", languageCode: "id-ID", languageCountry: "Indonesian - Indonesia" },
        { twoLettersCode: "is", languageCode: "is-IS", languageCountry: "Icelandic - Iceland" },
        { twoLettersCode: "it", languageCode: "it-IT", languageCountry: "Italian - Italy" },
        { twoLettersCode: "ja", languageCode: "ja-JP", languageCountry: "Japanese - Japan" },
        { twoLettersCode: "ka", languageCode: "ka-GE", languageCountry: "Georgian - Georgia" },
        { twoLettersCode: "kk", languageCode: "kk-KZ", languageCountry: "Kazakh - Kazakhstan" },
        { twoLettersCode: "kn", languageCode: "kn-IN", languageCountry: "Kannada - India" },
        { twoLettersCode: "ko", languageCode: "ko-KR", languageCountry: "Korean - Korea" },
        { twoLettersCode: "ky", languageCode: "ky-KG", languageCountry: "Kyrgyz - Kyrgyzstan" },
        { twoLettersCode: "lt", languageCode: "lt-LT", languageCountry: "Lithuanian - Lithuania" },
        { twoLettersCode: "lv", languageCode: "lv-LV", languageCountry: "Latvian - Latvia" },
        { twoLettersCode: "mk", languageCode: "mk-MK", languageCountry: "Macedonian - Former Yugoslav Republic of Macedonia" },
        { twoLettersCode: "mn", languageCode: "mn-MN", languageCountry: "Mongolian - Mongolia" },
        { twoLettersCode: "mr", languageCode: "mr-IN", languageCountry: "Marathi - India" },
        { twoLettersCode: "ms", languageCode: "ms-MY", languageCountry: "Malay - Malaysia" },
        { twoLettersCode: "nb", languageCode: "nb-NO", languageCountry: "Norwegian (Bokm?l) - Norway" },
        { twoLettersCode: "nl", languageCode: "nl-NL", languageCountry: "Dutch - The Netherlands" },
        { twoLettersCode: "nn", languageCode: "nn-NO", languageCountry: "Norwegian (Nynorsk) - Norway" },
        { twoLettersCode: "pa", languageCode: "pa-IN", languageCountry: "Punjabi - India" },
        { twoLettersCode: "pl", languageCode: "pl-PL", languageCountry: "Polish - Poland" },
        { twoLettersCode: "pt", languageCode: "pt-BR", languageCountry: "Portuguese - Brazil" },
        { twoLettersCode: "ro", languageCode: "ro-RO", languageCountry: "Romanian - Romania" },
        { twoLettersCode: "ru", languageCode: "ru-RU", languageCountry: "Russian - Russia" },
        { twoLettersCode: "sa", languageCode: "sa-IN", languageCountry: "Sanskrit - India" },
        { twoLettersCode: "sk", languageCode: "sk-SK", languageCountry: "Slovak - Slovakia" },
        { twoLettersCode: "sl", languageCode: "sl-SI", languageCountry: "Slovenian - Slovenia" },
        { twoLettersCode: "sq", languageCode: "sq-AL", languageCountry: "Albanian - Albania" },
        { twoLettersCode: "sv", languageCode: "sv-SE", languageCountry: "Swedish - Sweden" },
        { twoLettersCode: "sw", languageCode: "sw-KE", languageCountry: "Swahili - Kenya" },
        { twoLettersCode: "sy", languageCode: "syr-SY", languageCountry: "Syriac - Syria" },
        { twoLettersCode: "ta", languageCode: "ta-IN", languageCountry: "Tamil - India" },
        { twoLettersCode: "te", languageCode: "te-IN", languageCountry: "Telugu - India" },
        { twoLettersCode: "th", languageCode: "th-TH", languageCountry: "Thai - Thailand" },
        { twoLettersCode: "tr", languageCode: "tr-TR", languageCountry: "Turkish - Turkey" },
        { twoLettersCode: "tt", languageCode: "tt-RU", languageCountry: "Tatar - Russia" },
        { twoLettersCode: "uk", languageCode: "uk-UA", languageCountry: "Ukrainian - Ukraine" },
        { twoLettersCode: "ur", languageCode: "ur-PK", languageCountry: "Urdu - Pakistan" },
        { twoLettersCode: "zh", languageCode: "zh-CN", languageCountry: "Chinese - China" },
        { twoLettersCode: "zh", languageCode: "zh-TW", languageCountry: "Traditional Chinese - Taiwan" }
    ];

    /**
     * Resolves the content language array from the provided accept language and default accept language.
     *
     * @param acceptLanguage the accept language string to parse
     * @param defaultAcceptLanguage the default accept language string
     * @returns the content languages array
     */
    public static resolveContentLanguages(acceptLanguage: string, defaultAcceptLanguage: string): string[] {
        const operationId = "LanguageUtility.resolveContentLanguages";
        logger.info(`${operationId}: Entered`, { acceptLanguage, defaultAcceptLanguage }, operationId);

        // add default if no languages submitted
        const languages = acceptLanguage || defaultAcceptLanguage;

        // Remove white space and split by the comma
        const languagesArray = languages.replace(/\s+/g, "").split(",");

        // add default if not included with submission
        if (!languagesArray.includes(defaultAcceptLanguage)) {
            languagesArray.push(defaultAcceptLanguage);
        }

        const contentLanguages: Set<string> = new Set();

        for (const language of languagesArray) {
            // Split language by '-', '_', and '/'
            const languagePartArray: string[] = language.split(/[-_\/]/);

            // Format to match case of enums
            const findString1 = languagePartArray[0].toLowerCase();
            const findString2 = (languagePartArray.length > 1) ? languagePartArray[languagePartArray.length - 1].toLowerCase() : "";
            const findString = `${findString1}-${findString2}`;

            // if only 2 character language submitted look for first in twoLetterCode
            // if 5 are submitted look for first in languageCode
            const formalLanguage = this.DEFAULT_LANGUAGE_CODES.find((dlc: DefaultLanguageCodeLogicModel) => {
                if (findString2.length === 0) {
                    return dlc.twoLettersCode === findString1;
                } else {
                    return dlc.languageCode.toLowerCase() === findString;
                }
            });

            if (formalLanguage) {
                // If formal language is found, add it to the response array if it doesn't already exist
                const languageElement = formalLanguage.languageCode.replace("-", "/");
                contentLanguages.add(languageElement);
            }
        }

        return Array.from(contentLanguages);
    }

    /**
     * Converts a content language (xx/YY) to a language code (xx-YY).
     *
     * @param languageContent the content language value
     * @returns the language code value
     */
    public static toLanguageCode(languageContent: string): string {
        return languageContent.replace("/", "-");
    }
}
