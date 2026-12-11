import { Exclude, Expose } from "class-transformer";

/**
 * Multimedia descriptor sitting on a Tridion multimedia component.
 *
 * Present when the linked component points at a binary asset (image,
 * icon, pdf, video, etc.).
 */
@Exclude()
export class TridionRawComponentMultimediaLogicModel {
    @Expose()
    public MimeType?: string;

    @Expose()
    public Url?: string;

    @Expose()
    public FileName?: string;

    @Expose()
    public FileSize?: number;

    @Expose()
    public Width?: number;

    @Expose()
    public Height?: number;
}
