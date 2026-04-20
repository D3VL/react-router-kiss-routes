import { type RouteConfigEntry } from "@react-router/dev/routes";
import { adoptRoutes, getCollisionHash, getRouteId, getRoutePath, getRouteSegments, recursivelyFindFiles } from "./utils"
import type { InternalConfigRoute, RemixKissRoutesOptions, SegmentInfo } from "./types"
import path from "path"

const defaultOptions: RemixKissRoutesOptions = {
    app: './app',
    routes: 'routes',
    caseSensitive: false,
    variableCharacter: '$',
    pathlessCharacter: '_',
    delimiterCharacter: '.',
    layoutFileName: '_layout',
    indexFileName: '_index',
}

const routeModuleExts = ['.js', '.jsx', '.ts', '.tsx', '.md', '.mdx']
const serverRegex = /\.server\.(ts|tsx|js|jsx|md|mdx)$/

export default function kissRoutes(userOptions?: RemixKissRoutesOptions): RouteConfigEntry[] {

    const options = { ...defaultOptions, ...userOptions } as RemixKissRoutesOptions;
    const files = recursivelyFindFiles(path.join(options.app, options.routes))
        .map((filePath: string) => path.relative(options.app, filePath)) // make paths relative to app
        .map((filePath: string) => filePath.split(path.sep).join(path.posix.sep)) // normalize to posix paths
        .filter((filePath: string) => filePath.match(serverRegex) === null) // remove server files
        .filter((filePath: string) => routeModuleExts.includes(path.extname(filePath))); // remove non-route files

    const configRoutes = new Map<string, InternalConfigRoute>();

    for (const file of files) {
        const routeSegments = getRouteSegments(file, options);
        const lastSegment = routeSegments[routeSegments.length - 1];
        const isIndex = lastSegment?.value === options.indexFileName;
        const isLayout = lastSegment?.value === options.layoutFileName;
        const collisionHash = getCollisionHash(Array.from(routeSegments));

        // check for collisions
        if (configRoutes.has(collisionHash)) {
            throw new Error(`Conflicting route found: ${file} <-> ${configRoutes.get(collisionHash)?.file}`);
        }

        configRoutes.set(collisionHash, {
            path: isLayout ? undefined : getRoutePath(Array.from(routeSegments), options).replace(/^\//, ''),
            index: !!isIndex,
            caseSensitive: options.caseSensitive,
            id: getRouteId(Array.from(routeSegments)),
            parentId: undefined,
            file,
            // custom 
            isLayout,
            segments: Array.from(routeSegments),
            collisionHash,
        } as InternalConfigRoute);
    }

    const adopted = adoptRoutes(Array.from(configRoutes.values()), options);

    const buildRoutes = (parentId?: string): RouteConfigEntry[] => {
        const parent = adopted.find((route: InternalConfigRoute) => route.id === parentId) ?? {
            id: 'root',
            path: undefined,
            parentId: undefined,
            collisionHash: 'root',
            segments: [] as SegmentInfo[],
            isLayout: false,
        } as InternalConfigRoute;

        const routes = adopted.filter((route: InternalConfigRoute) => route.parentId === parent.id);
        const routeObjects: RouteConfigEntry[] = [];

        for (const route of routes) {
            const relativePath = parent ? route?.path?.slice((parent?.path ?? '').length) : route.path ?? route.path;
            const children = buildRoutes(route.id) as RouteConfigEntry[];

            const routeObject: RouteConfigEntry = {
                path: relativePath,
                file: route.file.replace(path.sep, path.posix.sep),
                id: route.id,
                caseSensitive: route.caseSensitive,
                index: route.index,
                ...(children.length > 0 && { children }),
            };

            routeObjects.push(routeObject);
        }

        return routeObjects;
    };

    return buildRoutes()
}

export { kissRoutes }