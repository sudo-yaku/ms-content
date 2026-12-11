import { Exclude, Expose } from "class-transformer";

@Exclude()
export class DefaultLanguageCodeLogicModel {
    @Expose()
    public twoLettersCode: string;

    @Expose()
    public languageCode: string;

    @Expose()
    public languageCountry: string;
}
