import { describe, it, expect } from "vitest"
import { createRequire } from "node:module"
import { mkdtempSync, mkdirSync, symlinkSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

// Next.js loads next.config.ts through a CommonJS require(), so the published
// entry points must resolve under the "require" condition as well as "import".
const packages = path.resolve(__dirname, "../../packages")

function withInstalledPackages<T>(fn: (require: NodeRequire) => T): T {
    const dir = mkdtempSync(path.join(tmpdir(), "agent-tail-require-"))
    try {
        const modules = path.join(dir, "node_modules")
        mkdirSync(modules)
        symlinkSync(path.join(packages, "agent-tail"), path.join(modules, "agent-tail"), "dir")
        symlinkSync(path.join(packages, "next-plugin"), path.join(modules, "next-plugin-agent-tail"), "dir")
        return fn(createRequire(path.join(dir, "index.cjs")))
    }
    finally {
        rmSync(dir, { recursive: true, force: true })
    }
}

describe("CommonJS resolution of package exports", () => {
    it("require() resolves agent-tail subpaths", () => {
        withInstalledPackages((require) => {
            expect(typeof require("agent-tail").LogManager).toBe("function")
            expect(typeof require("agent-tail/vite").agentTail).toBe("function")
            expect(typeof require("agent-tail/next").withAgentTail).toBe("function")
            expect(typeof require("agent-tail/next/handler").POST).toBe("function")
            expect(require("agent-tail/next/script").AgentTailScript).toBeDefined()
        })
    })

    it("require() resolves next-plugin-agent-tail subpaths", () => {
        withInstalledPackages((require) => {
            expect(typeof require("next-plugin-agent-tail").withAgentTail).toBe("function")
            expect(typeof require("next-plugin-agent-tail/handler").POST).toBe("function")
            expect(require("next-plugin-agent-tail/script").AgentTailScript).toBeDefined()
        })
    })
})
