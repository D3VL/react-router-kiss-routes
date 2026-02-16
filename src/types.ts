export enum SegmentType {
    PLAIN = 'plain',
    PARAM = 'param',
    IGNORE = 'ignore',
    DELIMITER = 'delimiter',
    HIDDEN = 'hidden',
    SPLAT = 'splat',
}

export enum parserState {
    START,
    IN_PLAIN,
    IN_PARAM,
    IN_IGNORE,
    END
}

export enum parserChar {
    PARAM = '$',
    SEPARATOR = '/',
    IGNORE_START = '[',
    IGNORE_END = ']',
    DOT = '.',
    PATHLESS = '_',
}

export type SegmentInfo = {
    value: string,
    type: SegmentType
}


export type RemixKissRoutesOptions = {
    app: string
    routes: string
    caseSensitive?: boolean
    variableCharacter?: string
    pathlessCharacter?: string
    delimiterCharacter?: string
    layoutFileName?: string
    indexFileName?: string
}

export type InternalConfigRoute = {
    path?: string
    index?: boolean
    caseSensitive?: boolean
    id: string
    parentId?: string
    file: string
    isLayout: boolean
    collisionHash: string
    segments: SegmentInfo[]
}