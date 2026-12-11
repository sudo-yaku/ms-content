import { ResolvedUrlLookupLogicModel } from "../models/logic/resolved-url-lookup.logic.model";

export class TridionRichTextUtility {
    // Matches the xhtml default-namespace declaration together with its leading whitespace,
    // so a clean strip (preserveSpace=false) leaves no stray space behind, while a byte-match
    // strip (preserveSpace=true) still reproduces the REST response's double/triple-space
    // artifacts via the fixed 2-space replacement.
    private static readonly XMLNS_PATTERN = /\s*(?:xmlns="http:\/\/www\.w3\.org\/1999\/xhtml"|xmlns="")/g;

    // The 5 XML-predefined entities plus the numeric apostrophe reference XML serializers
    // commonly emit instead of the named &apos; entity. Deliberately bounded to exactly
    // these — no broader numeric-character-reference (&#160;, etc.) decoding.
    // The named &nbsp; is the one exception, replaced with a regular space.
    private static readonly ENTITY_PATTERN = /&(amp|lt|gt|quot|apos|#39|nbsp);/g;
    private static readonly ENTITY_MAP: Record<string, string> = {
        "amp": "&", "lt": "<", "gt": ">", "quot": "\"", "apos": "'", "#39": "'", "nbsp": " "
    };
    private static readonly PRESERVED_ENTITY_NAMES = new Set(["quot", "lt", "gt"]);
    private static readonly ESCAPED_LESS_THAN_PATTERN = /\\u003c/gi;
    private static readonly ESCAPED_GREATER_THAN_PATTERN = /\\u003e/gi;
    private static readonly ESCAPED_NEWLINE_PATTERN = /\\n/g;

    // Matches an <a> opening tag together with its attribute list, so the attribute list
    // can be rebuilt (or left in place) based on whether it carries an xlink:href.
    private static readonly ANCHOR_TAG_PATTERN = /<a\b([^>]*)>/g;

    // Matches the xlink:href attribute value (a Tridion tcm id) within an anchor's attributes.
    private static readonly XLINK_HREF_ATTRIBUTE_PATTERN = /\sxlink:href="([^"]+)"/;

    // Matches a plain title attribute within an anchor's attributes.
    private static readonly TITLE_ATTRIBUTE_PATTERN = /\stitle="([^"]*)"/;

    // Matches the xhtml default-namespace declaration as it appears inside an anchor's
    // attribute list (as opposed to XMLNS_PATTERN, which matches it anywhere in the value).
    private static readonly ANCHOR_XHTML_NAMESPACE_ATTRIBUTE_PATTERN =
        /\sxmlns="http:\/\/www\.w3\.org\/1999\/xhtml"/g;

    // Matches the xlink namespace declaration within an anchor's attributes.
    private static readonly XLINK_NAMESPACE_ATTRIBUTE_PATTERN = /\sxmlns:xlink="http:\/\/www\.w3\.org\/1999\/xlink"/g;

    // Matches the xlink:title attribute within an anchor's attributes.
    private static readonly XLINK_TITLE_ATTRIBUTE_PATTERN = /\sxlink:title="[^"]*"/g;

    // Matches an <img> opening/self-closing tag together with its attribute list.
    private static readonly IMG_TAG_PATTERN = /<img\b([^>]*)>/g;

    // Matches the xlink:href attribute (with its leading space) within an img's attributes.
    // Removed entirely with no residual space, unlike the namespace/title attributes below.
    private static readonly IMG_XLINK_HREF_ATTRIBUTE_PATTERN = /\sxlink:href="[^"]*"/;

    // Matches only the xlink namespace declaration's name=value (no leading whitespace), so
    // removing it leaves its pre-existing separator spaces intact, reproducing the REST
    // response's multi-space artifact around the remaining attributes.
    private static readonly IMG_XLINK_NAMESPACE_ATTRIBUTE_PATTERN = /xmlns:xlink="http:\/\/www\.w3\.org\/1999\/xlink"/;

    // Matches only the xlink:title attribute's name=value (no leading whitespace), for the
    // same reason as IMG_XLINK_NAMESPACE_ATTRIBUTE_PATTERN above.
    private static readonly IMG_XLINK_TITLE_ATTRIBUTE_PATTERN = /xlink:title="[^"]*"/;

    /**
     * Replaces the redundant xmlns declaration with a single space, byte-matching the REST
     * response (content-by-ids). Pass `preserveSpace: false` to cleanly
     * remove it instead (content-labels).
     *
     * @param value the raw field string value
     * @param preserveSpace whether to reproduce the REST response's double-space artifact
     * @returns the value with the xmlns declaration replaced by a single space, or removed
     */
    public static stripRedundantNamespace(value: string, preserveSpace = true): string {
        return value.replace(this.XMLNS_PATTERN, preserveSpace ? "  " : "");
    }

    /**
     * Decodes the XML-predefined character entities exactly once, via a single
     * left-to-right regex pass (NOT sequential .replace() calls, NOT a loop) so that a
     * legitimately double-escaped source value (e.g. literal text "&amp;amp;") decodes to
     * "&amp;" — a single level — rather than being corrupted to "&".
     *
     * @param value the raw field string value
     * @param preserveTagsAndQuotes whether quot, lt, and gt entities should remain encoded
     * @returns the value with the 7 XML-predefined entities decoded
     */
    public static decodeXmlEntities(value: string, preserveTagsAndQuotes = false): string {
        return value.replace(this.ENTITY_PATTERN, (match, name: string) =>
            preserveTagsAndQuotes && this.PRESERVED_ENTITY_NAMES.has(name) ? match : this.ENTITY_MAP[name]
        );
    }

    /**
     * Converts literal Unicode escape sequences for HTML tag delimiters to characters.
     *
     * @param value the raw field string value
     * @returns the value with escaped tag delimiters normalized
     */
    public static normalizeEscapedHtmlTags(value: string): string {
        return value
            .replace(this.ESCAPED_LESS_THAN_PATTERN, "<")
            .replace(this.ESCAPED_GREATER_THAN_PATTERN, ">");
    }

    /**
     * Normalizes escaped newline sequences by converting the literal two-character
     * sequence "\n" into an actual newline character in a single pass.
     *
     * @param value the string value that may contain escaped newline sequences
     * @returns the value with all escaped newline sequences converted to newline characters
     */
    public static normalizeEscapedNewlines(value: string): string {
        return value.replace(this.ESCAPED_NEWLINE_PATTERN, "\n");
    }

    /**
     * Resolves Tridion `<a xlink:href="tcm:...">` anchors to real urls, byte-matching the
     * REST response's `ResolveRichTextLinks`. Falls back to the raw tcm id when unresolved.
     * Pass `preserveSpace: false` to cleanly remove the sibling xmlns attribute
     * instead of leaving the REST response's double-space artifact (content-labels).
     *
     * @param value the raw field string value
     * @param resolvedUrlByTcmId resolved urls keyed by tcm id
     * @param preserveSpace whether to reproduce the REST response's double-space artifact
     * @returns the value with anchor tags resolved to real urls
     */
    public static resolveRichTextLinks(
        value: string,
        resolvedUrlByTcmId?: ResolvedUrlLookupLogicModel,
        preserveSpace = true
    ): string {
        const shouldRemoveNamespaceAttributes = this.XLINK_HREF_ATTRIBUTE_PATTERN.test(value);

        return value.replace(this.ANCHOR_TAG_PATTERN, (_match, attributes: string) => {
            const xlinkHrefMatch = this.XLINK_HREF_ATTRIBUTE_PATTERN.exec(attributes);
            if (!xlinkHrefMatch) {
                const normalizedAttributes = shouldRemoveNamespaceAttributes ?
                    attributes
                        .replace(this.ANCHOR_XHTML_NAMESPACE_ATTRIBUTE_PATTERN, preserveSpace ? "  " : "")
                        .replace(this.XLINK_NAMESPACE_ATTRIBUTE_PATTERN, "")
                        .replace(this.XLINK_TITLE_ATTRIBUTE_PATTERN, "") :
                    attributes;
                return `<a${normalizedAttributes}>`;
            }

            const resolvedHref = resolvedUrlByTcmId?.[xlinkHrefMatch[1]];
            const href = typeof resolvedHref === "string" && resolvedHref.length > 0 ?
                resolvedHref :
                xlinkHrefMatch[1];
            const titleMatch = this.TITLE_ATTRIBUTE_PATTERN.exec(attributes);
            const titleAttribute = titleMatch ? ` title="${titleMatch[1]}"` : "";

            return `<a${titleAttribute}     href="${href}" target="_self">`;
        });
    }

    /**
     * Strips the Tridion xlink:href/xmlns:xlink/xlink:title metadata attributes from <img>
     * tags, byte-matching the REST response. Unlike anchors, the `src` attribute is already
     * the resolved asset path, so no url resolution is needed — only attribute removal.
     *
     * @param value the raw field string value
     * @returns the value with the img xlink metadata attributes removed
     */
    public static stripImageXlinkAttributes(value: string): string {
        return value.replace(this.IMG_TAG_PATTERN, (_match, attributes: string) => {
            if (!this.IMG_XLINK_HREF_ATTRIBUTE_PATTERN.test(attributes)) {
                return `<img${attributes}>`;
            }

            const normalizedAttributes = attributes
                .replace(this.IMG_XLINK_HREF_ATTRIBUTE_PATTERN, "")
                .replace(this.IMG_XLINK_NAMESPACE_ATTRIBUTE_PATTERN, "")
                .replace(this.IMG_XLINK_TITLE_ATTRIBUTE_PATTERN, "");

            return `<img${normalizedAttributes}>`;
        });
    }

    /**
     * Applies all normalization steps to a raw Tridion field value. Non-strings pass through.
     * Defaults to byte-matching the REST response's double-space namespace artifact
     * (content-by-ids/schema); pass `preserveSpace: false` for clean stripping (content-labels).
     *
     * @param value the raw field value
     * @param resolvedUrlByTcmId resolved urls keyed by tcm id, used to resolve anchor tags
     * @param preserveSpace whether to reproduce the REST response's double-space artifact
     * @param preserveTagsAndQuotes whether quot, lt, and gt entities should remain encoded
     * @returns the normalized value
     */
    public static normalize(
        value: unknown,
        resolvedUrlByTcmId?: ResolvedUrlLookupLogicModel,
        preserveSpace = true,
        preserveTagsAndQuotes = false
    ): unknown {
        if (typeof value !== "string") {
            return value;
        }
        const normalizedHtmlTags = this.normalizeEscapedHtmlTags(value);
        return this.normalizeEscapedNewlines(
            this.decodeXmlEntities(
                this.stripRedundantNamespace(
                    this.stripImageXlinkAttributes(
                        this.resolveRichTextLinks(normalizedHtmlTags, resolvedUrlByTcmId, preserveSpace)
                    ),
                    preserveSpace
                ),
                preserveTagsAndQuotes
            )
        );
    }
}
